import { useDados } from '../state/dados'

export function Cabecalho() {
  const { epoca } = useDados()
  return (
    <header className="flex items-center gap-3 px-4 pt-[calc(0.875rem+env(safe-area-inset-top))] pb-3">
      <img src={`${import.meta.env.BASE_URL}logo-fcp.png`} alt="" className="size-10 object-contain" />
      <p className="text-lg font-bold">Lugar Anual</p>
      <p className="numeros ml-auto text-lg text-nevoa">{epoca}</p>
    </header>
  )
}
