import type { DadosJogo } from '../../domain/tipos'
import { dataValida, eObjeto, horaValida, lerDadosJogo, par, texto, type Objeto } from '../validar'

/** Reconhece o formato e devolve os jogos do FC Porto. */
export function lerJogosDeJson(v: unknown): DadosJogo[] {
  if (eObjeto(v) && Array.isArray(v.matches)) return lerOpenFootball(v.matches)
  const lista = Array.isArray(v) ? v : eObjeto(v) && Array.isArray(v.jogos) ? v.jogos : null
  if (!lista) throw new Error('Não encontrei uma lista de jogos neste ficheiro.')
  const jogos = lista.map((j, i) => lerDadosJogo(j, i + 1))
  if (!jogos.length) throw new Error('A lista de jogos está vazia.')
  return jogos
}

/** Formato do projeto openfootball (domínio público). Só cobre a Primeira Liga. */
function lerOpenFootball(lista: unknown[]): DadosJogo[] {
  const jogos = lista
    .filter(eObjeto)
    .filter((m) => dataValida(m.date) && [m.team1, m.team2].includes('FC Porto'))
    .map((m): DadosJogo => {
      const emCasa = m.team1 === 'FC Porto'
      const final = eObjeto(m.score) && Array.isArray((m.score as Objeto).ft) ? ((m.score as Objeto).ft as unknown[]) : []
      const [golosPorto, golosAdversario] = emCasa ? par(final[0], final[1]) : par(final[1], final[0])
      const hora = horaValida(m.time) ? m.time : null
      return {
        adversario: nomeCurto(texto(emCasa ? m.team2 : m.team1)),
        competicao: 'liga',
        local: emCasa ? 'casa' : 'fora',
        data: m.date as string,
        hora,
        // Sem hora marcada, a data ainda é só a do fim de semana da jornada.
        dataPorConfirmar: hora === null && golosPorto === null,
        golosPorto,
        golosAdversario,
        penaltisPorto: null,
        penaltisAdversario: null,
      }
    })
  if (!jogos.length) throw new Error('Não encontrei jogos do FC Porto neste ficheiro.')
  return jogos
}

const NOMES: Record<string, string> = {
  'Sport Lisboa e Benfica': 'Benfica',
  'Sporting Clube de Portugal': 'Sporting',
  'Sporting Clube de Braga': 'SC Braga',
  'Vitória Guimarães': 'Vitória SC',
}

/** "GD Estoril Praia" → "Estoril", para bater certo com os nomes do dia a dia. */
function nomeCurto(nome: string): string {
  if (NOMES[nome]) return NOMES[nome]
  return nome
    .replace(/^(FC|CD|CF|CS|GD|SC) /, '')
    .replace(/ (FC|AC)$/, '')
    .replace(/^Estoril Praia$/, 'Estoril')
}
