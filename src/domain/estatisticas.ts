import { desfecho, fuiAoEstadio, notaMedia, porCronologia, temResultado } from './jogo'
import type { Jogo } from './tipos'

export interface Registo {
  jogos: number
  vitorias: number
  empates: number
  derrotas: number
  golosMarcados: number
  golosSofridos: number
}

export interface FatorLeo {
  comigo: Registo
  /** Jogos fora, em campo neutro e em casa a que faltei. Os que ainda não marquei ficam de fora. */
  semMim: Registo
  melhor: Jogo | null
  /** Só existe quando há pelo menos dois jogos com notas diferentes. */
  pior: Jogo | null
}

export function calcularFatorLeo(jogos: Jogo[]): FatorLeo {
  const comResultado = jogos.filter(temResultado)
  const comNota = jogos
    .filter((j) => fuiAoEstadio(j) && notaMedia(j) !== null)
    .sort((a, b) => nota(b) - nota(a) || diferenca(b) - diferenca(a) || porCronologia(b, a))
  const melhor = comNota[0] ?? null
  const ultimo = comNota.at(-1) ?? null

  return {
    comigo: registo(comResultado.filter(fuiAoEstadio)),
    semMim: registo(comResultado.filter((j) => j.local !== 'casa' || j.fui === false)),
    melhor,
    pior: melhor && ultimo && nota(ultimo) < nota(melhor) ? ultimo : null,
  }
}

const nota = (j: Jogo) => notaMedia(j) ?? 0
const diferenca = (j: Jogo) => (j.golosPorto ?? 0) - (j.golosAdversario ?? 0)

function registo(jogos: Jogo[]): Registo {
  const quantos = (d: string) => jogos.filter((j) => desfecho(j) === d).length
  return {
    jogos: jogos.length,
    vitorias: quantos('V'),
    empates: quantos('E'),
    derrotas: quantos('D'),
    golosMarcados: jogos.reduce((s, j) => s + (j.golosPorto ?? 0), 0),
    golosSofridos: jogos.reduce((s, j) => s + (j.golosAdversario ?? 0), 0),
  }
}

export const percentagem = (parte: number, total: number) => (total ? Math.round((parte / total) * 100) : 0)
