import type { Definicoes, Diario, Foto, Jogo } from '../../domain/tipos'
import type { Fusao } from '../bd'
import { encontrarJogo } from '../sources/juntar'

type Dados = { jogos: Jogo[]; fotos: Foto[]; definicoes: Definicoes }
/** definicoes a null: a conta ainda não as tem. */
type DadosConta = { jogos: Jogo[]; fotos: Foto[]; definicoes: Omit<Definicoes, 'ultimoBackup'> | null }

/**
 * Junta os dados que já estavam no telemóvel aos da conta em que se entrou. O mesmo jogo
 * pode existir nos dois com identificadores diferentes, porque cada telemóvel carrega o
 * calendário por si. Se ambos preencheram o mesmo campo, fica o da conta.
 */
export function fundir(local: Dados, conta: DadosConta): Fusao {
  const jogos = new Map(conta.jogos.map((j) => [j.id, j]))
  const usados = new Set<string>()
  const porEnviar: Fusao['porEnviar'] = []
  const novoId = new Map<string, string>()

  for (const meu of local.jogos) {
    const par = jogos.get(meu.id) ?? encontrarJogo(conta.jogos.filter((j) => !usados.has(j.id)), meu)
    const junto = par ? completar(par, meu) : meu
    if (par) usados.add(par.id)
    novoId.set(meu.id, junto.id)
    if (JSON.stringify(junto) !== JSON.stringify(par)) porEnviar.push({ tipo: 'jogo', id: junto.id })
    jogos.set(junto.id, junto)
  }

  const fotos = new Map(conta.fotos.map((f) => [f.id, f]))
  for (const f of local.fotos) {
    if (fotos.has(f.id)) continue
    fotos.set(f.id, { ...f, jogoId: novoId.get(f.jogoId) ?? f.jogoId })
    porEnviar.push({ tipo: 'foto', id: f.id })
  }

  const valorLugar = { ...local.definicoes.valorLugar, ...conta.definicoes?.valorLugar }
  const definicoes = { ...local.definicoes, ...conta.definicoes, valorLugar }
  if (!conta.definicoes || Object.keys(valorLugar).length > Object.keys(conta.definicoes.valorLugar).length) {
    porEnviar.push({ tipo: 'definicoes', id: 'atuais' })
  }
  return { jogos: [...jogos.values()], fotos: [...fotos.values()], definicoes, porEnviar }
}

/** Preenche o que falta no jogo da conta com o que está no telemóvel. */
function completar(daConta: Jogo, meu: Jogo): Jogo {
  const diario = Object.fromEntries(
    (Object.keys(daConta.diario) as (keyof Diario)[]).map((c) => [c, daConta.diario[c] || meu.diario[c]]),
  ) as unknown as Diario
  const semResultado = daConta.golosPorto === null
  return {
    ...daConta,
    golosPorto: semResultado ? meu.golosPorto : daConta.golosPorto,
    golosAdversario: semResultado ? meu.golosAdversario : daConta.golosAdversario,
    penaltisPorto: semResultado ? meu.penaltisPorto : daConta.penaltisPorto,
    penaltisAdversario: semResultado ? meu.penaltisAdversario : daConta.penaltisAdversario,
    fui: daConta.fui ?? meu.fui,
    precoBilhete: daConta.precoBilhete ?? meu.precoBilhete,
    incluidoNoLugar: daConta.incluidoNoLugar && meu.incluidoNoLugar,
    custoExtra: daConta.custoExtra ?? meu.custoExtra,
    diario,
  }
}
