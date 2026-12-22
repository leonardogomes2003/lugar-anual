import { epocaDe } from '../domain/epoca'
import { COMPETICOES, LOCAIS, diarioVazio, type Competicao, type DadosJogo, type Jogo, type Local } from '../domain/tipos'

export type Objeto = Record<string, unknown>

export const eObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v)

export const texto = (v: unknown) => (typeof v === 'string' ? v : '')

export const inteiro = (v: unknown): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null

export const dataValida = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v)

export const horaValida = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

/** Lê os dados de um jogo no formato da app. Lança um erro em português se faltar o essencial. */
export function lerDadosJogo(v: unknown, posicao: number): DadosJogo {
  const falha = (motivo: string) => new Error(`Jogo n.º ${posicao}: ${motivo}.`)
  if (!eObjeto(v)) throw falha('formato inválido')
  const adversario = texto(v.adversario).trim()
  if (!adversario) throw falha('falta o adversário')
  if (!dataValida(v.data)) throw falha('a data tem de estar no formato AAAA-MM-DD')
  if (!Object.hasOwn(COMPETICOES, texto(v.competicao))) throw falha(`competição desconhecida (${texto(v.competicao) || 'vazia'})`)
  if (!Object.hasOwn(LOCAIS, texto(v.local))) throw falha('o local tem de ser "casa", "fora" ou "neutro"')

  const [gp, ga] = par(v.golosPorto, v.golosAdversario)
  const [pp, pa] = gp !== null && gp === ga ? par(v.penaltisPorto, v.penaltisAdversario) : [null, null]
  return {
    adversario,
    competicao: v.competicao as Competicao,
    local: v.local as Local,
    data: v.data,
    hora: horaValida(v.hora) ? v.hora : null,
    dataPorConfirmar: v.dataPorConfirmar === true,
    golosPorto: gp,
    golosAdversario: ga,
    penaltisPorto: pp,
    penaltisAdversario: pa,
  }
}

/** Um resultado só vale com os dois números. */
export function par(a: unknown, b: unknown): [number, number] | [null, null] {
  const [x, y] = [inteiro(a), inteiro(b)]
  return x !== null && y !== null ? [x, y] : [null, null]
}

/** Lê um jogo completo de um backup, com presença, preços e diário. */
export function lerJogo(v: unknown, posicao: number): Jogo {
  const dados = lerDadosJogo(v, posicao)
  const o = v as Objeto
  if (!texto(o.id)) throw new Error(`Jogo n.º ${posicao}: falta o identificador.`)
  const d = eObjeto(o.diario) ? o.diario : {}
  const nota = (n: unknown) => Math.min(5, inteiro(n) ?? 0)
  return {
    ...dados,
    id: texto(o.id),
    fui: typeof o.fui === 'boolean' ? o.fui : null,
    precoBilhete: inteiro(o.precoBilhete),
    incluidoNoLugar: o.incluidoNoLugar !== false,
    custoExtra: inteiro(o.custoExtra),
    diario: {
      ...diarioVazio(),
      comQuem: texto(d.comQuem),
      marcadores: texto(d.marcadores),
      ambiente: nota(d.ambiente),
      exibicao: nota(d.exibicao),
      notas: texto(d.notas),
    },
  }
}

export const epocaValida = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}\/\d{2}$/.test(v) && epocaDe(`${v.slice(0, 4)}-07-01`) === v
