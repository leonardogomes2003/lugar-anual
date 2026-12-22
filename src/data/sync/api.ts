import { plural } from '../../domain/formatos'
import { API_CHAVE, API_URL } from './config'

export type TipoRegisto = 'jogo' | 'foto' | 'definicoes'

/** Um registo tal como anda entre o telemóvel e o servidor. dados a null quer dizer apagado. */
export interface Registo {
  tipo: TipoRegisto
  id: string
  dados: unknown
}
export interface Alteracao extends Registo {
  /** Quando foi alterado neste telemóvel, em milissegundos. */
  alterado: number
}
export interface Pagina {
  registos: Registo[]
  versao: number
  mais: boolean
}

/** Sem ligação ao servidor. Não é uma avaria: tenta-se outra vez mais tarde. */
export class ErroRede extends Error {}
export class ErroSessao extends Error {}

const MENSAGENS: Record<string, string> = {
  username_invalido: 'O username tem de ter 3 a 20 letras ou números, sem espaços nem acentos.',
  codigo_invalido: 'O código tem de ter 4 dígitos.',
  username_ocupado: 'Esse username já existe. Escolhe outro ou entra na conta.',
  dados_errados: 'Username ou código errado.',
  demasiadas_tentativas: 'Demasiadas tentativas. Espera uma hora e tenta outra vez.',
  sem_vagas: 'De momento não é possível criar mais contas.',
  pedido_invalido: 'O servidor recusou os dados.',
}

async function chamar(funcao: string, corpo: object): Promise<Record<string, unknown>> {
  let resposta: Response
  try {
    resposta = await fetch(`${API_URL}/rest/v1/rpc/${funcao}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: API_CHAVE },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(60_000),
    })
  } catch {
    throw new ErroRede('Sem ligação ao servidor. Verifica a internet.')
  }
  const dados = (await resposta.json().catch(() => null)) as Record<string, unknown> | null
  if (!resposta.ok) {
    if (dados?.message === 'sem_espaco') throw new Error('A tua conta não tem mais espaço. Apaga algumas fotos.')
    throw new ErroRede('O servidor não está a responder. Tenta mais tarde.')
  }
  const erro = dados?.erro
  if (erro === 'sessao_invalida') throw new ErroSessao('A sessão terminou. Entra outra vez.')
  if (erro === 'conta_bloqueada') {
    const minutos = Number(dados?.minutos) || 1
    const espera = minutos > 90 ? `${Math.ceil(minutos / 60)} horas` : plural(minutos, 'minuto', 'minutos')
    throw new Error(`Conta bloqueada por códigos errados. Tenta daqui a ${espera}.`)
  }
  if (erro) throw new Error(MENSAGENS[String(erro)] ?? 'Algo falhou. Tenta outra vez.')
  return dados ?? {}
}

export type Sessao = { username: string; token: string }

export const criarConta = async (username: string, codigo: string) =>
  (await chamar('lugar_criar_conta', { p_username: username, p_codigo: codigo })) as Sessao

export const entrar = async (username: string, codigo: string) =>
  (await chamar('lugar_entrar', { p_username: username, p_codigo: codigo })) as Sessao

export const sair = (token: string) => chamar('lugar_sair', { p_token: token })

export const sincronizar = async (token: string, desde: number, alteracoes: Alteracao[]) =>
  (await chamar('lugar_sincronizar', { p_token: token, p_desde: desde, p_alteracoes: alteracoes })) as unknown as Pagina
