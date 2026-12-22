import { describe, expect, it } from 'vitest'
import { calcularFatorLeo } from '../src/domain/estatisticas'
import { calcularFinancas, precoSugerido } from '../src/domain/financas'
import { formatarEuros, lerEuros } from '../src/domain/formatos'
import { epocaDe, epocaVizinha } from '../src/domain/epoca'
import { jogo } from './ajuda'

const HOJE = '2026-12-22'

describe('finanças do Lugar Anual', () => {
  it('divide o Lugar Anual pelos jogos a que fui e soma a poupança', () => {
    const f = calcularFinancas(
      [
        jogo({ fui: true, precoBilhete: 4000 }),
        jogo({ fui: true, precoBilhete: 6000 }),
        jogo({ fui: false, precoBilhete: 3000 }),
      ],
      25000,
      HOJE,
    )
    expect(f.custoPorJogo).toBe(12500)
    expect(f.saldo).toBe(-15000)
    expect(f.jogosParaPagar).toBe(3)
    expect(f.deixadoNaMesa).toBe(3000)
  })

  it('junta os extras ao custo e não conta como perdido um jogo fora do Lugar Anual', () => {
    const f = calcularFinancas(
      [
        jogo({ fui: true, precoBilhete: 5000, incluidoNoLugar: false, custoExtra: 1500 }),
        jogo({ fui: false, precoBilhete: 5000, incluidoNoLugar: false, custoExtra: 1500 }),
      ],
      10000,
      HOJE,
    )
    expect(f.custoTotal).toBe(11500)
    expect(f.saldo).toBe(-6500)
    expect(f.deixadoNaMesa).toBe(0)
  })

  it('ignora jogos fora e jogos futuros, e avisa do que falta preencher', () => {
    const f = calcularFinancas(
      [
        jogo({ local: 'fora', fui: true, precoBilhete: 9900 }),
        jogo({ data: '2027-01-19', precoBilhete: 9900 }),
        jogo({ fui: null }),
        jogo({ fui: true, precoBilhete: null }),
      ],
      10000,
      HOJE,
    )
    expect(f.jogosFui).toBe(1)
    expect(f.valorBilhetes).toBe(0)
    expect(f.porMarcar).toHaveLength(1)
    expect(f.semPreco).toHaveLength(1)
    expect(f.jogosParaPagar).toBeNull()
  })

  it('não divide por zero antes do primeiro jogo', () => {
    expect(calcularFinancas([], 10000, HOJE).custoPorJogo).toBeNull()
  })

  it('sugere o último preço da mesma competição', () => {
    const novo = jogo({ data: '2026-12-13' })
    const jogos = [
      novo,
      jogo({ data: '2026-09-20', precoBilhete: 5000 }),
      jogo({ data: '2026-08-09', precoBilhete: 2000 }),
      jogo({ data: '2026-11-04', precoBilhete: 7000, competicao: 'champions' }),
    ]
    expect(precoSugerido(jogos, novo)).toBe(5000)
  })
})

describe('O Fator Leo', () => {
  const nota = (ambiente: number, exibicao: number) => ({ comQuem: '', marcadores: '', notas: '', ambiente, exibicao })
  const bom = jogo({ fui: true, golosPorto: 3, golosAdversario: 1, diario: nota(5, 5) })
  const mau = jogo({ fui: true, golosPorto: 0, golosAdversario: 2, diario: nota(3, 1) })
  const penaltis = jogo({ fui: true, golosPorto: 1, golosAdversario: 1, penaltisPorto: 3, penaltisAdversario: 1 })
  const porMarcar = jogo({ fui: null, golosPorto: 1, golosAdversario: 0 })
  const ausente = jogo({ fui: false, golosPorto: 4, golosAdversario: 0 })

  it('conta só os jogos em que estive, com penáltis como empate', () => {
    const { comigo, semMim } = calcularFatorLeo([bom, mau, penaltis, ausente, porMarcar])
    expect(comigo).toEqual({ jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golosMarcados: 4, golosSofridos: 4 })
    expect(semMim.jogos).toBe(1)
  })

  it('escolhe o melhor e o pior pelas notas', () => {
    const f = calcularFatorLeo([mau, bom, penaltis])
    expect(f.melhor).toBe(bom)
    expect(f.pior).toBe(mau)
    expect(calcularFatorLeo([bom]).pior).toBeNull()
  })
})

describe('formatos', () => {
  it('lê valores escritos à portuguesa', () => {
    expect(['25', '25,5', '25.50', '1.250,00', '1.250', '180 €'].map(lerEuros)).toEqual([2500, 2550, 2550, 125000, 125000, 18000])
    expect(['', 'abc', '-5', '1,234'].map(lerEuros)).toEqual([null, null, null, null])
  })
  it('escreve euros', () => {
    expect(formatarEuros(2550).replace(/\s/g, ' ')).toBe('25,50 €')
    expect(formatarEuros(2500).replace(/\s/g, ' ')).toBe('25 €')
  })
  it('sabe a que época pertence cada data', () => {
    expect([epocaDe('2026-07-01'), epocaDe('2027-06-30'), epocaVizinha('2099/00', -1)]).toEqual(['2026/27', '2026/27', '2098/99'])
  })
})
