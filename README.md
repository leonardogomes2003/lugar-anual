# Lugar Anual

App para o telemóvel com a época do FC Porto, as contas do Lugar Anual e o diário de jogos no Dragão. Os dados ficam no telemóvel, em IndexedDB. Ter conta é opcional: serve para os guardar também online e abrir noutro telemóvel.

## Correr no computador

Precisas do [Node.js](https://nodejs.org) 22.12 ou mais recente.

```bash
npm install
npm run dev
```

Abre o endereço que aparece (normalmente `http://localhost:5173`).

Para a testar no telemóvel, na mesma rede Wi-Fi, usa `npm run dev:telemovel` e abre no telemóvel o endereço "Network". Assim dá para experimentar tudo, menos instalar e usar sem rede: os browsers só permitem isso em HTTPS.

## Instalar no telemóvel

1. Envia as alterações para o ramo `main` no GitHub. O workflow em `.github/workflows/publicar.yml` testa e publica a app no GitHub Pages (em Settings → Pages, a origem tem de ser "GitHub Actions").
2. Noutro alojamento com HTTPS, corre `npm run build` e publica a pasta `dist/`.
3. Abre o endereço no telemóvel e instala:
   - **iPhone:** no Safari, Partilhar → Adicionar ao ecrã principal.
   - **Android:** no Chrome, menu ⋮ → Adicionar ao ecrã principal.

O que fica publicado é só a app vazia. Sem conta, os teus dados nunca saem do telemóvel.

Começa a preencher só depois de instalares. Os dados pertencem ao endereço e ao browser onde os escreveste, e no iPhone a app instalada não partilha dados com o Safari. Para os mudar de sítio, usa Exportar e Importar backup.

## Contas

Cada conta tem um username e um código de 4 dígitos, e só vê os seus dados. A base de dados é Postgres no Supabase, criada por `supabase/migrations/`:

- As tabelas estão no esquema `lugar_anual`, que a API não expõe. A app só usa as funções `lugar_criar_conta`, `lugar_entrar`, `lugar_sair` e `lugar_sincronizar`.
- O código é guardado com bcrypt. Ao fim de 5 códigos errados a conta fica bloqueada 15 minutos, e o tempo duplica a cada bloqueio, até um dia. Há também limites por endereço IP.
- Um código de 4 dígitos é uma proteção básica. Quem administra a base de dados consegue ver os dados.
- A app grava sempre primeiro no telemóvel e envia depois. Se o mesmo jogo mudar em dois telemóveis, fica a alteração mais recente.
- O endereço e a chave pública estão em `src/data/sync/config.ts`.

Para repor um código esquecido, no editor SQL do Supabase:

```sql
update lugar_anual.contas
set codigo_hash = extensions.crypt('1234', extensions.gen_salt('bf', 10)), falhas = 0, bloqueios = 0, bloqueada_ate = null
where username = 'nome';
```

## Pôr o emblema oficial

Substitui `public/logo-fcp.png` pela tua imagem, com o mesmo nome. O ideal é um PNG quadrado com fundo transparente e pelo menos 512×512. Os ícones da app são gerados a partir dela sempre que corres `npm run dev` ou `npm run build`.

## Como são feitas as contas

| Valor | Conta |
| --- | --- |
| Custo total | Lugar Anual + extras pagos nos jogos a que foste |
| Custo por jogo | Custo total ÷ jogos a que foste |
| Poupança | Bilhetes individuais dos jogos a que foste − custo total |
| Deixado na mesa | Bilhetes dos jogos em casa a que faltaste e que estavam incluídos |

Contam só jogos em casa da época escolhida. Um jogo decidido nos penáltis conta como empate.

## Estrutura

```
public/
  logo-fcp.png               emblema (substituir)
  dados/epoca-2026-27.json   calendário incluído
scripts/gerar-icones.mjs     ícones a partir do emblema
src/
  domain/                    tipos, finanças, estatísticas, épocas (sem React)
  data/
    bd.ts                    IndexedDB
    backup.ts                exportar e importar
    fotos.ts                 compressão das fotos
    sync/                    contas e sincronização
    validar.ts               validação de tudo o que vem de fora
    sources/                 fontes de jogos e regras para os juntar
  state/dados.tsx            estado da app, gravado no IndexedDB
  components/                barra inferior, cabeçalho, folha, campos
  features/                  dashboard, jogos, estatisticas, definicoes
tests/                       npm test
```

## Importar jogos

Nas Definições podes importar um ficheiro ou um endereço. São aceites o formato do [openfootball](https://github.com/openfootball/football.json) e este:

```json
{
  "jogos": [
    {
      "data": "2026-12-28",
      "hora": "20:45",
      "competicao": "liga",
      "adversario": "Nacional",
      "local": "casa",
      "golosPorto": 2,
      "golosAdversario": 0
    }
  ]
}
```

- `competicao`: `liga`, `taca-portugal`, `taca-liga`, `supertaca`, `champions`, `liga-europa` ou `outra`.
- `local`: `casa`, `fora` ou `neutro`.
- Opcionais: `hora`, `golosPorto`, `golosAdversario`, `penaltisPorto`, `penaltisAdversario`, `dataPorConfirmar`.

A importação nunca mexe na presença, nos preços nem no diário, e uma fonte atrasada não apaga resultados que já tens.

Para ligar uma API, cria em `src/data/sources/` um objeto que cumpra a interface `FonteDeJogos` e junta-o à lista `FONTES`. A API tem de aceitar pedidos feitos pelo browser (CORS).
