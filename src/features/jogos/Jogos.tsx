import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Segmentos } from '../../components/Campos'
import { mesEAno } from '../../domain/formatos'
import { COMPETICOES, type Competicao, type Jogo } from '../../domain/tipos'
import { useDados } from '../../state/dados'
import { CarregarCalendario } from '../definicoes/CarregarCalendario'
import { LinhaJogo } from './LinhaJogo'

type FiltroLocal = 'todos' | 'casa' | 'fora'

export function Jogos({ abrirJogo, adicionar }: { abrirJogo: (id: string) => void; adicionar: () => void }) {
  const { jogos, hoje, epoca } = useDados()
  const [local, setLocal] = useState<FiltroLocal>('todos')
  const [competicao, setCompeticao] = useState<Competicao | null>(null)

  const competicoes = (Object.keys(COMPETICOES) as Competicao[]).filter((c) => jogos.some((j) => j.competicao === c))
  const visiveis = jogos.filter(
    (j) => (local === 'todos' || j.local === local) && (!competicao || j.competicao === competicao),
  )
  const proximo = visiveis.find((j) => j.data >= hoje)

  // Ao abrir, mostra o próximo jogo em vez do início da época.
  const refProximo = useRef<HTMLDivElement>(null)
  useEffect(() => {
    refProximo.current?.scrollIntoView({ block: 'center' })
  }, [])

  return (
    <>
      <div className="sticky top-0 z-10 -mx-4 space-y-3 bg-noite px-4 pt-[max(0.25rem,env(safe-area-inset-top))] pb-3">
        <h1 className="sr-only">Jogos</h1>
        <Segmentos
          nome="Casa ou fora"
          valor={local}
          mudar={setLocal}
          opcoes={[
            { valor: 'todos', nome: 'Todos' },
            { valor: 'casa', nome: 'Casa' },
            { valor: 'fora', nome: 'Fora' },
          ]}
        />
        {competicoes.length > 1 && (
          <div role="group" aria-label="Competição" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
            {[null, ...competicoes].map((c) => (
              <button
                key={c ?? 'todas'}
                type="button"
                aria-pressed={competicao === c}
                onClick={() => setCompeticao(c)}
                className="min-h-10 shrink-0 rounded-full border border-linha px-4 text-sm font-semibold text-nevoa aria-pressed:border-azul-claro aria-pressed:text-branco"
              >
                {c ? COMPETICOES[c].curto : 'Todas'}
              </button>
            ))}
          </div>
        )}
      </div>

      {jogos.length === 0 ? (
        <div className="space-y-4 py-8">
          <p className="text-nevoa">Ainda não há jogos em {epoca}. Carrega o calendário ou toca em + para adicionar um jogo.</p>
          <CarregarCalendario />
        </div>
      ) : visiveis.length === 0 ? (
        <p className="py-8 text-nevoa">Não há jogos com estes filtros.</p>
      ) : (
        porMes(visiveis).map(([mes, doMes]) => (
          <section key={mes} className="mb-6">
            <h2 className="mb-2 text-sm font-semibold text-nevoa first-letter:uppercase">{mesEAno(doMes[0].data)}</h2>
            <div className="space-y-2">
              {doMes.map((j) => (
                <div key={j.id} ref={j === proximo ? refProximo : undefined}>
                  {j === proximo && <p className="mb-1 text-sm font-semibold text-azul-claro">Próximo jogo</p>}
                  <LinhaJogo jogo={j} abrir={abrirJogo} />
                </div>
              ))}
            </div>
          </section>
        ))
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-md justify-end px-4">
        <button
          type="button"
          aria-label="Adicionar jogo"
          onClick={adicionar}
          className="botao-principal pointer-events-auto grid size-14 place-items-center rounded-2xl shadow-lg shadow-black/40"
        >
          <Plus aria-hidden />
        </button>
      </div>
    </>
  )
}

function porMes(jogos: Jogo[]): [string, Jogo[]][] {
  const meses = new Map<string, Jogo[]>()
  for (const j of jogos) {
    const mes = j.data.slice(0, 7)
    meses.set(mes, [...(meses.get(mes) ?? []), j])
  }
  return [...meses]
}
