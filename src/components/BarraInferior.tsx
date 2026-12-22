import { CalendarDays, ChartNoAxesColumn, Settings, Ticket } from 'lucide-react'

export const SEPARADORES = [
  { id: 'dashboard', nome: 'Dashboard', Icone: Ticket },
  { id: 'jogos', nome: 'Jogos', Icone: CalendarDays },
  { id: 'estatisticas', nome: 'Estatísticas', Icone: ChartNoAxesColumn },
  { id: 'definicoes', nome: 'Definições', Icone: Settings },
] as const

export type Separador = (typeof SEPARADORES)[number]['id']

export function BarraInferior({ ativo, mudar }: { ativo: Separador; mudar: (s: Separador) => void }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-linha bg-noite/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {SEPARADORES.map(({ id, nome, Icone }) => (
          <button
            key={id}
            type="button"
            aria-current={ativo === id ? 'page' : undefined}
            onClick={() => mudar(id)}
            className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold text-nevoa aria-[current=page]:text-branco"
          >
            <span
              className={`grid h-7 w-14 place-items-center rounded-full transition-colors ${ativo === id ? 'bg-azul' : ''}`}
            >
              <Icone size={20} aria-hidden />
            </span>
            {nome}
          </button>
        ))}
      </div>
    </nav>
  )
}
