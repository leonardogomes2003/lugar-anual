import { calendarioIncluido, EPOCA_INCLUIDA } from '../../data/sources'
import { useDados } from '../../state/dados'
import { useImportacao } from './useImportacao'

/** Atalho para começar com a época já preenchida. Só aparece se a app trouxer essa época. */
export function CarregarCalendario() {
  const { epoca } = useDados()
  const { ocupado, mensagem, importar } = useImportacao()
  if (epoca !== EPOCA_INCLUIDA) return null
  return (
    <div>
      <button
        type="button"
        disabled={ocupado}
        onClick={() => void importar(() => calendarioIncluido.obter(epoca))}
        className="botao botao-secundario w-full"
      >
        Carregar os jogos de {epoca}
      </button>
      {mensagem?.erro && <p role="alert" className="mt-2 text-sm text-alerta">{mensagem.texto}</p>}
    </div>
  )
}
