import type { Definicoes, Foto, Jogo } from '../../domain/tipos'
import * as bd from '../bd'
import { escreverFoto, lerDefinicoes, lerFoto } from '../registos'
import { lerJogo } from '../validar'
import * as api from './api'
import { fundir } from './fundir'

const POR_ENVIO = 50

/** Envia o que está pendente e recebe o que mudou. Chama aoReceber a cada página. */
export async function sincronizarConta(aoReceber: (r: bd.Recebidos) => void): Promise<void> {
  for (;;) {
    const conta = await bd.lerConta()
    if (!conta?.token) return
    const lote = escolherLote(await bd.lerPendentes())
    const alteracoes = await Promise.all(lote.map(escrever))
    const pagina = await api.sincronizar(conta.token, conta.versao, alteracoes)
    await bd.limparPendentes(lote)
    aoReceber(await bd.receber(pagina.registos, pagina.versao))
    if (!pagina.mais && !(await bd.lerPendentes()).length) return
  }
}

/** Os jogos vão juntos; cada foto vai sozinha, porque é muito maior. */
function escolherLote(pendentes: bd.Pendente[]): bd.Pendente[] {
  const leves = pendentes.filter((p) => p.tipo !== 'foto')
  return leves.length ? leves.slice(0, POR_ENVIO) : pendentes.slice(0, 1)
}

async function escrever(p: bd.Pendente): Promise<api.Alteracao> {
  const valor = await bd.lerRegisto(p)
  let dados: unknown = valor ?? null
  if (valor && p.tipo === 'foto') dados = await escreverFoto(valor as Foto)
  if (valor && p.tipo === 'definicoes') dados = lerDefinicoes(valor)
  return { ...p, dados }
}

/**
 * Liga este telemóvel a uma conta. Descarrega primeiro tudo o que ela tem e só no fim grava,
 * de uma vez: se a rede falhar a meio, os dados do telemóvel ficam como estavam.
 */
export async function ligarConta(sessao: api.Sessao): Promise<{ jogos: Jogo[]; definicoes: Definicoes; conta: bd.Conta }> {
  const jogos = new Map<string, Jogo>()
  const fotos = new Map<string, Foto>()
  let definicoes: ReturnType<typeof lerDefinicoes> | null = null
  let versao = 0
  for (let mais = true; mais; ) {
    const pagina = await api.sincronizar(sessao.token, versao, [])
    for (const r of pagina.registos) {
      if (!r.dados) continue
      if (r.tipo === 'jogo') jogos.set(r.id, lerJogo(r.dados, jogos.size + 1))
      if (r.tipo === 'definicoes') definicoes = lerDefinicoes(r.dados)
      const foto = r.tipo === 'foto' ? lerFoto(r.dados) : null
      if (foto) fotos.set(foto.id, foto)
    }
    ;({ versao, mais } = pagina)
  }

  const [local, fotosLocais] = await Promise.all([bd.lerTudo(), bd.lerTodasAsFotos()])
  const fusao = fundir(
    { ...local, fotos: fotosLocais },
    { jogos: [...jogos.values()], fotos: [...fotos.values()], definicoes },
  )
  const conta = { username: sessao.username, token: sessao.token, versao }
  await bd.gravarFusao(fusao, conta)
  return { jogos: fusao.jogos, definicoes: fusao.definicoes, conta }
}
