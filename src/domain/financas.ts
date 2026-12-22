import { fuiAoEstadio, jaComecou, porCronologia } from './jogo'
import type { Jogo } from './tipos'

export interface Financas {
  /** Lugar Anual mais os extras pagos nos jogos a que fui. */
  custoTotal: number
  extras: number
  jogosFui: number
  /** null enquanto não houver nenhum jogo. */
  custoPorJogo: number | null
  /** Soma dos bilhetes individuais dos jogos a que fui. */
  valorBilhetes: number
  /** Negativo enquanto o Lugar Anual não se pagou. */
  saldo: number
  /** Ao preço médio dos bilhetes registados. null se já se pagou ou se não há preços. */
  jogosParaPagar: number | null
  deixadoNaMesa: number
  jogosFalhados: number
  /** Bilhetes por jogo, por ordem, para desenhar a barra. */
  parcelas: { id: string; adversario: string; valor: number }[]
  semPreco: Jogo[]
  porMarcar: Jogo[]
}

export function calcularFinancas(jogos: Jogo[], valorLugar: number, hoje: string): Financas {
  const emCasa = jogos.filter((j) => j.local === 'casa' && jaComecou(j, hoje)).sort(porCronologia)
  const fui = emCasa.filter(fuiAoEstadio)
  // Um jogo fora do Lugar Anual não estava pago, por isso faltar não desperdiça nada.
  const falhados = emCasa.filter((j) => j.fui === false && j.incluidoNoLugar)

  const extras = soma(fui.map((j) => (j.incluidoNoLugar ? 0 : (j.custoExtra ?? 0))))
  const custoTotal = valorLugar + extras
  const comPreco = fui.filter((j) => j.precoBilhete !== null)
  const valorBilhetes = soma(comPreco.map((j) => j.precoBilhete ?? 0))
  const saldo = valorBilhetes - custoTotal
  const media = comPreco.length ? valorBilhetes / comPreco.length : 0

  return {
    custoTotal,
    extras,
    jogosFui: fui.length,
    custoPorJogo: fui.length ? custoTotal / fui.length : null,
    valorBilhetes,
    saldo,
    jogosParaPagar: saldo < 0 && media > 0 ? Math.ceil(-saldo / media) : null,
    deixadoNaMesa: soma(falhados.map((j) => j.precoBilhete ?? 0)),
    jogosFalhados: falhados.length,
    parcelas: comPreco.map((j) => ({ id: j.id, adversario: j.adversario, valor: j.precoBilhete ?? 0 })),
    semPreco: [...fui, ...falhados].filter((j) => j.precoBilhete === null).sort(porCronologia),
    porMarcar: emCasa.filter((j) => j.fui === null),
  }
}

const soma = (valores: number[]) => valores.reduce((a, b) => a + b, 0)

/** Último preço que registei na mesma competição, para sugerir no jogo seguinte. */
export function precoSugerido(jogos: Jogo[], jogo: Jogo): number | null {
  const anteriores = jogos
    .filter((j) => j.id !== jogo.id && j.local === 'casa' && j.competicao === jogo.competicao && j.precoBilhete !== null)
    .sort(porCronologia)
  return anteriores.at(-1)?.precoBilhete ?? null
}
