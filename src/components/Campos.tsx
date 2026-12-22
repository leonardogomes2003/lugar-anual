import { Star } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { lerEuros } from '../domain/formatos'

export function Campo({ nome, ajuda, children }: { nome: string; ajuda?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {nome}
      </label>
      {children(id)}
      {ajuda && <div className="mt-1.5 text-sm text-nevoa">{ajuda}</div>}
    </div>
  )
}

const paraTexto = (centimos: number | null) =>
  centimos === null ? '' : (centimos / 100).toFixed(centimos % 100 ? 2 : 0).replace('.', ',')

/** Campo de euros. Guarda à medida que se escreve; um valor inválido é assinalado e não é guardado. */
export function CampoEuros(props: {
  nome: string
  valor: number | null
  mudar: (centimos: number | null) => void
  ajuda?: ReactNode
}) {
  const [texto, setTexto] = useState(paraTexto(props.valor))
  const [ultimo, setUltimo] = useState(props.valor)
  // O valor mudou por fora (por exemplo, ao aceitar o preço sugerido).
  if (props.valor !== ultimo) {
    setUltimo(props.valor)
    setTexto(paraTexto(props.valor))
  }
  const invalido = texto.trim() !== '' && lerEuros(texto) === null

  return (
    <Campo nome={props.nome} ajuda={invalido ? <span className="text-alerta">Escreve um valor como 25 ou 25,50.</span> : props.ajuda}>
      {(id) => (
        <div className="relative">
          <input
            id={id}
            className="campo numeros pr-10 text-xl!"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            aria-invalid={invalido}
            value={texto}
            onChange={(e) => {
              const novo = e.target.value
              setTexto(novo)
              const valor = lerEuros(novo)
              if (valor !== null || novo.trim() === '') {
                setUltimo(valor)
                props.mudar(valor)
              }
            }}
          />
          <span className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-nevoa">€</span>
        </div>
      )}
    </Campo>
  )
}

interface PropsSegmentos<T> {
  nome: string
  opcoes: { valor: T; nome: string }[]
  valor: T | null
  mudar: (v: T) => void
}

export function Segmentos<T extends string | boolean>({ nome, opcoes, valor, mudar }: PropsSegmentos<T>) {
  return (
    <div role="group" aria-label={nome} className="flex rounded-xl bg-noite p-1">
      {opcoes.map((o) => (
        <button
          key={String(o.valor)}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => mudar(o.valor)}
          className="min-h-11 flex-1 rounded-lg px-2 text-sm font-semibold text-nevoa transition-colors aria-pressed:bg-azul aria-pressed:text-white"
        >
          {o.nome}
        </button>
      ))}
    </div>
  )
}

export function Interruptor({ nome, ligado, mudar }: { nome: string; ligado: boolean; mudar: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      onClick={() => mudar(!ligado)}
      className="flex min-h-12 w-full items-center justify-between gap-4 text-left text-sm font-semibold"
    >
      {nome}
      <span className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${ligado ? 'bg-azul' : 'bg-linha'}`}>
        <span className={`size-5 rounded-full bg-white transition-transform ${ligado ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

/** De 1 a 5. Tocar outra vez na mesma estrela limpa a nota. */
export function Estrelas({ nome, valor, mudar }: { nome: string; valor: number; mudar: (n: number) => void }) {
  return (
    <div role="group" aria-label={nome} className="flex items-center justify-between">
      <span className="text-sm font-semibold">{nome}</span>
      <div className="-mr-2 flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} de 5`}
            aria-pressed={valor === n}
            onClick={() => mudar(valor === n ? 0 : n)}
            className="grid size-11 place-items-center"
          >
            <Star size={26} aria-hidden className={n <= valor ? 'fill-ouro text-ouro' : 'text-nevoa'} />
          </button>
        ))}
      </div>
    </div>
  )
}
