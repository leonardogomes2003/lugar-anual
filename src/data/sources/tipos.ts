import type { DadosJogo } from '../../domain/tipos'

/**
 * Uma fonte de jogos. Para ligar uma API nova, cria um ficheiro nesta pasta que
 * devolva DadosJogo[] e junta-o à lista FONTES em ./index.ts. O resto da app não muda.
 */
export interface FonteDeJogos {
  id: string
  nome: string
  descricao: string
  obter(epoca: string): Promise<DadosJogo[]>
}
