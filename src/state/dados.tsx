import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import * as bd from '../data/bd'
import type { Backup } from '../data/backup'
import { juntarJogos } from '../data/sources/juntar'
import { epocaDe, hojeIso } from '../domain/epoca'
import { calcularFinancas } from '../domain/financas'
import { porCronologia } from '../domain/jogo'
import type { DadosJogo, Definicoes, Jogo } from '../domain/tipos'

interface Estado {
  jogos: Jogo[]
  definicoes: Definicoes
}

function useCriarDados(iniciais: Estado) {
  const [estado, setEstado] = useState(iniciais)
  const [erro, setErro] = useState<string | null>(null)
  // A referência tem sempre o estado mais recente, mesmo com vários toques seguidos.
  const atual = useRef(estado)

  const aplicar = useCallback((novo: Estado, gravar: Promise<unknown>) => {
    atual.current = novo
    setEstado(novo)
    return gravar.catch((e: unknown) => {
      setErro('Não consegui gravar no telemóvel. Verifica se há espaço livre e faz um backup.')
      throw e
    })
  }, [])

  const acoes = useMemo(() => {
    const porJogos = (alterados: Jogo[]) => {
      const mapa = new Map(atual.current.jogos.map((j) => [j.id, j]))
      for (const j of alterados) mapa.set(j.id, j)
      return aplicar({ ...atual.current, jogos: [...mapa.values()] }, bd.guardarJogos(alterados))
    }
    return {
      /** O erro já aparece no ecrã, por isso quem chama não precisa de o tratar. */
      guardarJogo: (jogo: Jogo) => void porJogos([jogo]).catch(() => {}),
      alterarJogo(id: string, mudancas: Partial<Jogo>) {
        const jogo = atual.current.jogos.find((j) => j.id === id)
        if (jogo) void porJogos([{ ...jogo, ...mudancas }]).catch(() => {})
      },
      apagarJogo(id: string) {
        const jogos = atual.current.jogos.filter((j) => j.id !== id)
        void aplicar({ ...atual.current, jogos }, bd.apagarJogo(id)).catch(() => {})
      },
      async importarJogos(importados: DadosJogo[]) {
        const juncao = juntarJogos(atual.current.jogos, importados)
        await porJogos(juncao.alterados)
        return juncao
      },
      alterarDefinicoes(mudancas: Partial<Definicoes>) {
        const definicoes = { ...atual.current.definicoes, ...mudancas }
        void aplicar({ ...atual.current, definicoes }, bd.guardarDefinicoes(definicoes)).catch(() => {})
      },
      /** Grava primeiro: se falhar, os dados que estavam na app continuam lá. */
      async restaurar({ jogos, fotos, definicoes }: Backup) {
        await bd.substituirTudo(jogos, fotos, definicoes)
        atual.current = { jogos, definicoes }
        setEstado(atual.current)
      },
    }
  }, [aplicar])

  const { definicoes } = estado
  const jogos = useMemo(
    () => estado.jogos.filter((j) => epocaDe(j.data) === definicoes.epocaAtiva).sort(porCronologia),
    [estado.jogos, definicoes.epocaAtiva],
  )
  const hoje = hojeIso()
  const valorLugar = definicoes.valorLugar[definicoes.epocaAtiva] ?? 0
  const financas = useMemo(() => calcularFinancas(jogos, valorLugar, hoje), [jogos, valorLugar, hoje])

  return {
    ...acoes,
    /** Jogos da época ativa, por ordem. */
    jogos,
    todosOsJogos: estado.jogos,
    definicoes,
    epoca: definicoes.epocaAtiva,
    valorLugar,
    financas,
    hoje,
    erro,
    limparErro: () => setErro(null),
  }
}

type Dados = ReturnType<typeof useCriarDados>
const Contexto = createContext<Dados | null>(null)

export function ProvedorDados({ iniciais, children }: { iniciais: Estado; children: ReactNode }) {
  return <Contexto value={useCriarDados(iniciais)}>{children}</Contexto>
}

export function useDados(): Dados {
  const dados = use(Contexto)
  if (!dados) throw new Error('useDados só funciona dentro de <ProvedorDados>')
  return dados
}
