-- Contas da app Lugar Anual: username + código de 4 dígitos.
--
-- As tabelas ficam num esquema que a API não expõe. A app só lhes chega pelas quatro
-- funções lugar_* no fim, que verificam sempre a sessão e só tocam na conta dela.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create schema lugar_anual;
revoke all on schema lugar_anual from public;

create table lugar_anual.contas (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9._-]{3,20}$'),
  codigo_hash text not null,
  falhas int not null default 0,
  bloqueios int not null default 0,
  bloqueada_ate timestamptz,
  criada_em timestamptz not null default now()
);

-- Só se guarda o resumo do token: quem ler a tabela não consegue usar as sessões.
create table lugar_anual.sessoes (
  token_hash bytea primary key,
  conta_id uuid not null references lugar_anual.contas on delete cascade,
  usada_em timestamptz not null default now()
);
create index on lugar_anual.sessoes (conta_id);

create sequence lugar_anual.versoes;

-- "dados" a null quer dizer que o registo foi apagado.
create table lugar_anual.registos (
  conta_id uuid not null references lugar_anual.contas on delete cascade,
  tipo text not null check (tipo in ('jogo', 'foto', 'definicoes')),
  id text not null check (length(id) between 1 and 64),
  dados jsonb,
  tamanho int not null,
  alterado_em bigint not null,
  versao bigint not null,
  primary key (conta_id, tipo, id)
);
create index on lugar_anual.registos (conta_id, versao);

-- Para travar quem experimenta códigos ou cria contas em série a partir do mesmo sítio.
create table lugar_anual.tentativas (
  origem text not null,
  tipo text not null check (tipo in ('falha', 'criacao')),
  quando timestamptz not null default now()
);
create index on lugar_anual.tentativas (origem, tipo, quando);

alter table lugar_anual.contas enable row level security;
alter table lugar_anual.sessoes enable row level security;
alter table lugar_anual.registos enable row level security;
alter table lugar_anual.tentativas enable row level security;

create function lugar_anual.origem() returns text
language sql stable set search_path = '' as $$
  select coalesce(
    nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip',
    'desconhecida'
  )
$$;

create function lugar_anual.quantas(p_tipo text) returns bigint
language sql stable set search_path = '' as $$
  select count(*) from lugar_anual.tentativas
  where origem = lugar_anual.origem() and tipo = p_tipo and quando > now() - interval '1 hour'
$$;

create function lugar_anual.abrir_sessao(p_conta uuid) returns text
language plpgsql set search_path = '' as $$
declare
  v_token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from lugar_anual.sessoes where usada_em < now() - interval '1 year';
  insert into lugar_anual.sessoes (token_hash, conta_id)
  values (extensions.digest(v_token, 'sha256'), p_conta);
  return v_token;
end $$;

create function public.lugar_criar_conta(p_username text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_username text := lower(trim(p_username));
  v_conta uuid;
begin
  if v_username is null or v_username !~ '^[a-z0-9._-]{3,20}$' then
    return jsonb_build_object('erro', 'username_invalido');
  end if;
  if p_codigo is null or p_codigo !~ '^[0-9]{4}$' then
    return jsonb_build_object('erro', 'codigo_invalido');
  end if;

  -- Uma criação de cada vez, para os limites não serem furados por pedidos em paralelo.
  perform pg_advisory_xact_lock(hashtext('lugar_anual.criar_conta'));
  delete from lugar_anual.tentativas where quando < now() - interval '1 day';
  if lugar_anual.quantas('criacao') >= 5 then
    return jsonb_build_object('erro', 'demasiadas_tentativas');
  end if;
  if (select count(*) from lugar_anual.contas) >= 50 then
    return jsonb_build_object('erro', 'sem_vagas');
  end if;

  insert into lugar_anual.contas (username, codigo_hash)
  values (v_username, extensions.crypt(p_codigo, extensions.gen_salt('bf', 10)))
  on conflict (username) do nothing
  returning id into v_conta;
  if v_conta is null then
    return jsonb_build_object('erro', 'username_ocupado');
  end if;
  insert into lugar_anual.tentativas (origem, tipo) values (lugar_anual.origem(), 'criacao');
  return jsonb_build_object('username', v_username, 'token', lugar_anual.abrir_sessao(v_conta));
end $$;

-- Os erros são devolvidos, nunca lançados: um erro desfazia a contagem das falhas.
create function public.lugar_entrar(p_username text, p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_conta lugar_anual.contas;
  v_minutos int;
begin
  perform pg_advisory_xact_lock(hashtext('lugar_anual.entrar:' || lugar_anual.origem()));
  if lugar_anual.quantas('falha') >= 20 then
    return jsonb_build_object('erro', 'demasiadas_tentativas');
  end if;

  select * into v_conta from lugar_anual.contas where username = lower(trim(p_username)) for update;
  if v_conta.bloqueada_ate > now() then
    return jsonb_build_object(
      'erro', 'conta_bloqueada',
      'minutos', ceil(extract(epoch from v_conta.bloqueada_ate - now()) / 60)::int
    );
  end if;

  -- Sem conta, faz na mesma o trabalho do resumo, para o tempo de resposta não a denunciar.
  if v_conta.id is not null and v_conta.codigo_hash = extensions.crypt(coalesce(p_codigo, ''), v_conta.codigo_hash) then
    update lugar_anual.contas set falhas = 0, bloqueios = 0, bloqueada_ate = null where id = v_conta.id;
    return jsonb_build_object('username', v_conta.username, 'token', lugar_anual.abrir_sessao(v_conta.id));
  elsif v_conta.id is null then
    perform extensions.crypt(coalesce(p_codigo, ''), extensions.gen_salt('bf', 10));
  end if;

  insert into lugar_anual.tentativas (origem, tipo) values (lugar_anual.origem(), 'falha');
  if v_conta.falhas + 1 >= 5 then
    -- 15 minutos, depois 30, 60… até um dia.
    v_minutos := least(15 * 2 ^ least(v_conta.bloqueios, 10), 1440);
    update lugar_anual.contas
    set falhas = 0, bloqueios = bloqueios + 1, bloqueada_ate = now() + make_interval(mins => v_minutos)
    where id = v_conta.id;
    return jsonb_build_object('erro', 'conta_bloqueada', 'minutos', v_minutos);
  end if;
  update lugar_anual.contas set falhas = falhas + 1 where id = v_conta.id;
  return jsonb_build_object('erro', 'dados_errados');
end $$;

create function public.lugar_sair(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from lugar_anual.sessoes where token_hash = extensions.digest(p_token, 'sha256')
$$;

-- Recebe as alterações do telemóvel e devolve o que mudou desde a versão p_desde.
-- Em conflito, ganha a alteração mais recente.
create function public.lugar_sincronizar(p_token text, p_desde bigint, p_alteracoes jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_conta uuid;
  v_agora bigint := (extract(epoch from now()) * 1000)::bigint;
  v_topo bigint;
  v_ultima bigint;
  v_registos jsonb;
  v_vencidos jsonb;
begin
  update lugar_anual.sessoes set usada_em = now()
  where token_hash = extensions.digest(p_token, 'sha256') and usada_em > now() - interval '1 year'
  returning conta_id into v_conta;
  if v_conta is null then
    return jsonb_build_object('erro', 'sessao_invalida');
  end if;
  -- Um telemóvel de cada vez por conta: assim nenhuma versão fica por ver.
  perform 1 from lugar_anual.contas where id = v_conta for update;

  if jsonb_typeof(p_alteracoes) is distinct from 'array' or jsonb_array_length(p_alteracoes) > 200
     or octet_length(p_alteracoes::text) > 6000000 then
    return jsonb_build_object('erro', 'pedido_invalido');
  end if;

  insert into lugar_anual.registos as r (conta_id, tipo, id, dados, tamanho, alterado_em, versao)
  select v_conta, a.tipo, a.id, nullif(a.dados, 'null'::jsonb),
         coalesce(octet_length(nullif(a.dados, 'null'::jsonb)::text), 0),
         -- Um relógio adiantado não pode ganhar para sempre.
         least(a.alterado, v_agora), nextval('lugar_anual.versoes')
  from (
    select distinct on (x.tipo, x.id) x.*
    from jsonb_to_recordset(p_alteracoes) as x(tipo text, id text, dados jsonb, alterado bigint)
    order by x.tipo, x.id, x.alterado desc
  ) a
  on conflict (conta_id, tipo, id) do update
  set dados = excluded.dados, tamanho = excluded.tamanho, alterado_em = excluded.alterado_em, versao = excluded.versao
  where excluded.alterado_em >= r.alterado_em;

  -- Protege o espaço da base de dados. O erro desfaz o que este pedido gravou.
  if (select count(*) > 5000 or sum(tamanho) > 60000000 from lugar_anual.registos where conta_id = v_conta)
     or (jsonb_array_length(p_alteracoes) > 0 and (select sum(tamanho) > 250000000 from lugar_anual.registos)) then
    raise exception 'sem_espaco' using errcode = 'P0001';
  end if;

  -- Alterações que perderam: devolve-se a versão que ganhou.
  select coalesce(jsonb_agg(jsonb_build_object('tipo', r.tipo, 'id', r.id, 'dados', r.dados)), '[]')
  into v_vencidos
  from lugar_anual.registos r
  join jsonb_to_recordset(p_alteracoes) as x(tipo text, id text, alterado bigint)
    on x.tipo = r.tipo and x.id = r.id
  where r.conta_id = v_conta and r.alterado_em > x.alterado;

  select coalesce(max(versao), 0) into v_topo from lugar_anual.registos where conta_id = v_conta;

  -- Uma página de cada vez, até cerca de 2 MB, sem repetir o que acabou de chegar daqui.
  select coalesce(jsonb_agg(jsonb_build_object('tipo', p.tipo, 'id', p.id, 'dados', p.dados) order by p.versao), '[]'),
         max(p.versao)
  into v_registos, v_ultima
  from (
    select r.*, sum(r.tamanho) over (order by r.versao) - r.tamanho as antes
    from lugar_anual.registos r
    where r.conta_id = v_conta and r.versao > p_desde
      and not exists (
        select 1 from jsonb_to_recordset(p_alteracoes) as x(tipo text, id text)
        where x.tipo = r.tipo and x.id = r.id
      )
  ) p
  where p.antes < 2000000;

  return jsonb_build_object(
    'registos', v_registos || v_vencidos,
    'versao', case when v_ultima is null then v_topo else v_ultima end,
    'mais', v_ultima is not null and v_ultima < v_topo
  );
end $$;

revoke all on all tables in schema lugar_anual from public;
revoke all on all functions in schema lugar_anual from public;
revoke all on function public.lugar_criar_conta(text, text), public.lugar_entrar(text, text),
  public.lugar_sair(text), public.lugar_sincronizar(text, bigint, jsonb) from public;
grant execute on function public.lugar_criar_conta(text, text), public.lugar_entrar(text, text),
  public.lugar_sair(text), public.lugar_sincronizar(text, bigint, jsonb) to anon;
