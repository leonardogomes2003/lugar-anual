import type { Jogo } from './tipos'

type ComResultado = Pick<Jogo, 'golosPorto' | 'golosAdversario'>

export const temResultado = (j: ComResultado) => j.golosPorto !== null && j.golosAdversario !== null

/** Um jogo decidido nos penáltis conta como empate, como nas estatísticas oficiais. */
export function desfecho(j: ComResultado): 'V' | 'E' | 'D' | null {
  if (j.golosPorto === null || j.golosAdversario === null) return null
  if (j.golosPorto === j.golosAdversario) return 'E'
  return j.golosPorto > j.golosAdversario ? 'V' : 'D'
}

/** A partir do dia do jogo já se pode marcar a presença. */
export const jaComecou = (j: Jogo, hoje: string) => j.data <= hoje

export const fuiAoEstadio = (j: Jogo) => j.local === 'casa' && j.fui === true

export const porCronologia = (a: Jogo, b: Jogo) =>
  a.data.localeCompare(b.data) || (a.hora ?? '').localeCompare(b.hora ?? '')

/** Média das notas dadas (Ambiente e Exibição), ou null se não houver nenhuma. */
export function notaMedia(j: Jogo): number | null {
  const notas = [j.diario.ambiente, j.diario.exibicao].filter((n) => n > 0)
  return notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null
}
