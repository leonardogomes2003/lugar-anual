import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  titulo: string
  fechar: () => void
  /** Num formulário, um toque fora por engano não deve perder o que se escreveu. */
  fecharAoTocarFora?: boolean
  children: ReactNode
}

/** Folha que sobe do fundo do ecrã. Usa <dialog>, por isso o botão Voltar do Android também a fecha. */
export function Folha({ titulo, fechar, fecharAoTocarFora = true, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialogo = ref.current
    dialogo?.showModal()
    return () => dialogo?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      // O fecho feito pela limpeza do efeito não deve chegar aqui: nesse caso já não está no ecrã.
      onClose={(e) => e.target === e.currentTarget && !e.currentTarget.open && fechar()}
      onClick={(e) => fecharAoTocarFora && e.target === e.currentTarget && fechar()}
      className="folha mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-bancada text-branco"
    >
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-bancada py-2 pr-2 pl-5">
        <h2 className="flex-1 text-lg font-bold">{titulo}</h2>
        <button type="button" aria-label="Fechar" onClick={fechar} className="grid size-12 place-items-center text-nevoa">
          <X aria-hidden />
        </button>
      </div>
      <div className="px-5 pt-1 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  )
}
