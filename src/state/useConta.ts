import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as bd from '../data/bd'
import * as api from '../data/sync/api'
import { ligarConta, sincronizarConta } from '../data/sync/sincronizador'

export type EstadoSync = { fase: 'a-sincronizar' | 'em-dia' | 'sem-rede' } | { fase: 'erro'; mensagem: string }

interface Opcoes {
  inicial: bd.Conta | null
  aoReceber: (r: bd.Recebidos) => void
  /** Todos os dados do telemóvel mudaram: ao entrar ou sair de uma conta. */
  aoTrocar: (dados: Awaited<ReturnType<typeof bd.lerTudo>>) => void
}

/** Conta ligada a este telemóvel e sincronização em segundo plano. Sem conta, não faz nenhum pedido. */
export function useConta({ inicial, aoReceber, aoTrocar }: Opcoes) {
  const [conta, setConta] = useState(inicial)
  const [estado, setEstado] = useState<EstadoSync>({ fase: 'em-dia' })
  const emCurso = useRef<Promise<boolean> | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined)

  /** Devolve true se ficou tudo em dia. */
  const sincronizar = useCallback((): Promise<boolean> => {
    emCurso.current ??= (async () => {
      setEstado({ fase: 'a-sincronizar' })
      try {
        await sincronizarConta(aoReceber)
        setEstado({ fase: 'em-dia' })
        return true
      } catch (e) {
        if (e instanceof api.ErroRede) setEstado({ fase: 'sem-rede' })
        else setEstado({ fase: 'erro', mensagem: e instanceof Error ? e.message : 'Não consegui sincronizar.' })
        if (e instanceof api.ErroSessao) {
          const atual = await bd.lerConta()
          if (atual) {
            await bd.guardarConta({ ...atual, token: null })
            setConta({ ...atual, token: null })
          }
        }
        return false
      } finally {
        emCurso.current = null
      }
    })()
    return emCurso.current
  }, [aoReceber])

  const ligada = Boolean(conta?.token)

  /** Depois de uma alteração: espera que se acabe de escrever. */
  const agendar = useCallback(() => {
    if (!ligada) return
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(async () => {
      await emCurso.current
      void sincronizar()
    }, 1500)
  }, [ligada, sincronizar])

  useEffect(() => {
    if (!ligada) return
    const tentar = () => document.visibilityState === 'visible' && void sincronizar()
    tentar()
    addEventListener('online', tentar)
    document.addEventListener('visibilitychange', tentar)
    return () => {
      clearTimeout(temporizador.current)
      removeEventListener('online', tentar)
      document.removeEventListener('visibilitychange', tentar)
    }
  }, [ligada, sincronizar])

  const acoes = useMemo(() => {
    const ligar = async (abrir: typeof api.entrar, username: string, codigo: string) => {
      const anterior = await bd.lerConta()
      const nome = username.trim().toLowerCase()
      if (anterior && anterior.username !== nome) {
        throw new Error(`Este telemóvel tem dados da conta ${anterior.username}. Entra primeiro nessa conta.`)
      }
      const dados = await ligarConta(await abrir(nome, codigo))
      aoTrocar(dados)
      setConta(dados.conta)
    }
    return {
      entrar: (username: string, codigo: string) => ligar(api.entrar, username, codigo),
      criarConta: (username: string, codigo: string) => ligar(api.criarConta, username, codigo),
      async sair() {
        clearTimeout(temporizador.current)
        await emCurso.current
        // Sair apaga os dados do telemóvel, por isso só depois de estarem todos na conta.
        if (!(await sincronizar())) {
          throw new Error('Não saí da conta porque ainda há alterações por enviar. Tenta outra vez quando tiveres internet.')
        }
        const atual = await bd.lerConta()
        if (atual?.token) await api.sair(atual.token).catch(() => {})
        await bd.limparTudo()
        setConta(null)
        aoTrocar(await bd.lerTudo())
      },
    }
  }, [aoTrocar, sincronizar])

  return { conta, estadoSync: estado, sincronizar, agendarSync: agendar, ...acoes }
}
