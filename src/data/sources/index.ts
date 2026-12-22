import type { DadosJogo } from '../../domain/tipos'
import { lerJogosDeJson } from './formatos'
import type { FonteDeJogos } from './tipos'

/** Calendário que vem dentro da app: funciona sem rede. */
export const EPOCA_INCLUIDA = '2026/27'

const calendarioIncluido: FonteDeJogos = {
  id: 'incluido',
  nome: 'Calendário incluído na app',
  descricao: 'Todas as competições de 2026/27, à data de 22 de dezembro de 2026',
  async obter(epoca) {
    if (epoca !== EPOCA_INCLUIDA) throw new Error(`A app só traz o calendário de ${EPOCA_INCLUIDA}.`)
    return obterDeUrl(`${import.meta.env.BASE_URL}dados/epoca-2026-27.json`)
  },
}

const openFootball: FonteDeJogos = {
  id: 'openfootball',
  nome: 'Resultados da Liga pela internet',
  descricao: 'Só a Primeira Liga, projeto openfootball. Pode ter semanas de atraso',
  obter(epoca) {
    const pasta = epoca.replace('/', '-')
    return obterDeUrl(`https://raw.githubusercontent.com/openfootball/football.json/master/${pasta}/pt.1.json`)
  },
}

export const FONTES: FonteDeJogos[] = [calendarioIncluido, openFootball]
export { calendarioIncluido }

/** Descarrega um JSON e lê os jogos. O pedido não leva nenhum dado meu. */
export async function obterDeUrl(url: string): Promise<DadosJogo[]> {
  let resposta: Response
  try {
    resposta = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' })
  } catch {
    throw new Error('Não consegui ligar. Verifica a internet ou se o site permite o acesso.')
  }
  if (resposta.status === 404) throw new Error('Não há dados nesse endereço para esta época.')
  if (!resposta.ok) throw new Error(`O site respondeu com um erro (${resposta.status}).`)
  let json: unknown
  try {
    json = await resposta.json()
  } catch {
    throw new Error('O endereço não devolveu um JSON válido.')
  }
  return lerJogosDeJson(json)
}

export async function obterDeFicheiro(ficheiro: File): Promise<DadosJogo[]> {
  let json: unknown
  try {
    json = JSON.parse(await ficheiro.text())
  } catch {
    throw new Error('Este ficheiro não é um JSON válido.')
  }
  return lerJogosDeJson(json)
}
