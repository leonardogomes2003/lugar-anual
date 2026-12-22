import { useRegisterSW } from 'virtual:pwa-register/react'
import { useDados } from '../state/dados'

/** Faixa por cima da barra inferior: erro ao gravar ou versão nova da app. */
export function Avisos() {
  const { erro, limparErro } = useDados()
  const {
    needRefresh: [haVersaoNova],
    updateServiceWorker,
  } = useRegisterSW()

  if (!erro && !haVersaoNova) return null
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-sm items-center gap-3 rounded-xl border border-linha bg-bancada-2 py-2 pr-2 pl-4 shadow-lg"
    >
      <p className={`flex-1 text-sm ${erro ? 'text-alerta' : ''}`}>{erro ?? 'Há uma versão nova da app.'}</p>
      <button
        type="button"
        className="botao botao-principal text-sm"
        onClick={() => (erro ? limparErro() : void updateServiceWorker(true))}
      >
        {erro ? 'Fechar' : 'Atualizar'}
      </button>
    </div>
  )
}
