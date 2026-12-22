import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { CampoEuros } from '../../components/Campos'
import { epocaVizinha } from '../../domain/epoca'
import { useDados } from '../../state/dados'
import { SeccaoConta } from './SeccaoConta'
import { SeccaoBackup } from './SeccaoBackup'
import { SeccaoImportar } from './SeccaoImportar'

export function Definicoes() {
  const { epoca, definicoes, alterarDefinicoes } = useDados()
  const mudarEpoca = (passo: number) => alterarDefinicoes({ epocaAtiva: epocaVizinha(epoca, passo) })

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Definições</h1>
      <Seccao titulo="Lugar Anual">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Época</span>
          <div className="-mr-3 flex items-center">
            <button type="button" aria-label="Época anterior" onClick={() => mudarEpoca(-1)} className="grid size-12 place-items-center">
              <ChevronLeft aria-hidden />
            </button>
            <span aria-live="polite" className="numeros w-20 text-center text-xl">
              {epoca}
            </span>
            <button type="button" aria-label="Época seguinte" onClick={() => mudarEpoca(1)} className="grid size-12 place-items-center">
              <ChevronRight aria-hidden />
            </button>
          </div>
        </div>
        <CampoEuros
          key={epoca}
          nome={`Valor pago em ${epoca}`}
          valor={definicoes.valorLugar[epoca] ?? null}
          mudar={(valor) => {
            const { [epoca]: _, ...outras } = definicoes.valorLugar
            alterarDefinicoes({ valorLugar: valor ? { ...outras, [epoca]: valor } : outras })
          }}
          ajuda="Inclui todas as competições. Se um jogo tiver custo extra, regista-o na ficha desse jogo."
        />
      </Seccao>
      <SeccaoConta />
      <SeccaoImportar />
      <SeccaoBackup />
    </div>
  )
}

export function Seccao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl bg-bancada p-5">
      <h2 className="text-lg font-bold">{titulo}</h2>
      {children}
    </section>
  )
}

export function BotaoFicheiro(props: { nome: string; desativado?: boolean; escolher: (f: File) => void }) {
  return (
    <label className="botao botao-secundario w-full cursor-pointer focus-within:outline-2 focus-within:outline-azul-claro">
      {props.nome}
      <input
        type="file"
        accept=".json,application/json"
        disabled={props.desativado}
        className="sr-only"
        onChange={(e) => {
          const ficheiro = e.target.files?.[0]
          e.target.value = ''
          if (ficheiro) props.escolher(ficheiro)
        }}
      />
    </label>
  )
}
