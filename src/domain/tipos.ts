export const COMPETICOES = {
  liga: { nome: 'Primeira Liga', curto: 'Liga' },
  'taca-portugal': { nome: 'Taça de Portugal', curto: 'Taça' },
  'taca-liga': { nome: 'Taça da Liga', curto: 'Taça da Liga' },
  supertaca: { nome: 'Supertaça', curto: 'Supertaça' },
  champions: { nome: 'Liga dos Campeões', curto: 'Champions' },
  'liga-europa': { nome: 'Liga Europa', curto: 'Liga Europa' },
  outra: { nome: 'Outra', curto: 'Outra' },
} as const

export type Competicao = keyof typeof COMPETICOES
export type Local = 'casa' | 'fora' | 'neutro'

export const LOCAIS: Record<Local, string> = { casa: 'Casa', fora: 'Fora', neutro: 'Campo neutro' }

/** Os dados do jogo em si. É só isto que uma importação pode alterar. */
export interface DadosJogo {
  adversario: string
  competicao: Competicao
  local: Local
  /** AAAA-MM-DD, hora de Portugal. */
  data: string
  /** HH:MM, ou null quando ainda não se sabe. */
  hora: string | null
  dataPorConfirmar: boolean
  golosPorto: number | null
  golosAdversario: number | null
  penaltisPorto: number | null
  penaltisAdversario: number | null
}

export interface Diario {
  comQuem: string
  marcadores: string
  /** 1 a 5, ou 0 quando não há nota. */
  ambiente: number
  exibicao: number
  notas: string
}

/** Os valores em euros são guardados em cêntimos, para as somas serem exatas. */
export interface Jogo extends DadosJogo {
  id: string
  /** null: ainda não respondi. */
  fui: boolean | null
  precoBilhete: number | null
  incluidoNoLugar: boolean
  custoExtra: number | null
  diario: Diario
}

export interface Foto {
  id: string
  jogoId: string
  imagem: Blob
}

export interface Definicoes {
  epocaAtiva: string
  /** Valor pago por época, em cêntimos. */
  valorLugar: Record<string, number>
  ultimoBackup: string | null
}

export const MAX_FOTOS = 2

export const diarioVazio = (): Diario => ({ comQuem: '', marcadores: '', ambiente: 0, exibicao: 0, notas: '' })

export function novoJogo(dados: DadosJogo): Jogo {
  return {
    ...dados,
    id: novoId(),
    fui: null,
    precoBilhete: null,
    incluidoNoLugar: true,
    custoExtra: null,
    diario: diarioVazio(),
  }
}

/** crypto.randomUUID só existe em HTTPS; ao testar no telemóvel por http://192.168… é preciso outro caminho. */
export function novoId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')
}
