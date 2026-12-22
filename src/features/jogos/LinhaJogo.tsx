import { Check, TriangleAlert } from 'lucide-react'
import { diaDaSemana, diaDoMes, mesCurto } from '../../domain/formatos'
import { jaComecou, temResultado } from '../../domain/jogo'
import { COMPETICOES, type Jogo } from '../../domain/tipos'
import { useDados } from '../../state/dados'
import { Desfecho, Marcador } from './Marcador'

interface Props {
  jogo: Jogo
  abrir: (id: string) => void
  /** Fora da lista por meses, mostra o mês em vez do dia da semana. */
  comMes?: boolean
}

export function LinhaJogo({ jogo, abrir, comMes = false }: Props) {
  const { hoje } = useDados()
  const passou = jaComecou(jogo, hoje)
  const porMarcar = jogo.local === 'casa' && passou && jogo.fui === null

  return (
    <article className="rounded-xl bg-bancada">
      <button type="button" onClick={() => abrir(jogo.id)} className="flex w-full items-center gap-4 p-4 text-left">
        <div className="w-9 shrink-0 text-center">
          <p className="numeros text-2xl leading-none">{jogo.dataPorConfirmar ? `~${diaDoMes(jogo.data)}` : diaDoMes(jogo.data)}</p>
          <p className="mt-1 text-xs text-nevoa">{comMes ? mesCurto(jogo.data) : jogo.dataPorConfirmar ? 'a definir' : diaDaSemana(jogo.data)}</p>
        </div>
        <div className="min-w-0 flex-1">
          <Marcador jogo={jogo} />
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-nevoa">
            <span>{COMPETICOES[jogo.competicao].nome}</span>
            {jogo.local === 'neutro' && <span>Campo neutro</span>}
            {!temResultado(jogo) && jogo.hora && <span className="font-semibold text-branco">{jogo.hora}</span>}
            <Presenca jogo={jogo} passou={passou} />
          </p>
        </div>
        <Desfecho jogo={jogo} />
      </button>
      {porMarcar && <MarcarPresenca jogo={jogo} abrir={abrir} />}
    </article>
  )
}

function Presenca({ jogo, passou }: { jogo: Jogo; passou: boolean }) {
  if (jogo.local !== 'casa' || !passou || jogo.fui === null) return null
  return (
    <>
      {jogo.fui ? (
        <span className="inline-flex items-center gap-1 font-semibold text-ouro">
          <Check size={14} aria-hidden /> Fui
        </span>
      ) : (
        <span>Não fui</span>
      )}
      {jogo.precoBilhete === null && (jogo.fui || jogo.incluidoNoLugar) && (
        <span className="inline-flex items-center gap-1">
          <TriangleAlert size={13} aria-hidden /> Falta o preço
        </span>
      )}
    </>
  )
}

/** "Sim" abre logo a ficha, para pôr o preço e o diário enquanto a memória está fresca. */
export function MarcarPresenca({ jogo, abrir }: { jogo: Jogo; abrir: (id: string) => void }) {
  const { alterarJogo } = useDados()
  const responder = (fui: boolean) => {
    alterarJogo(jogo.id, { fui })
    if (fui) abrir(jogo.id)
  }
  return (
    <div role="group" aria-label={`Fui ao estádio: ${jogo.adversario}`} className="flex items-center gap-2 px-4 pb-4">
      <span className="flex-1 text-sm font-semibold">Fui ao estádio?</span>
      <button type="button" onClick={() => responder(true)} className="botao botao-principal min-h-11! px-5! text-sm">
        Sim
      </button>
      <button type="button" onClick={() => responder(false)} className="botao botao-secundario min-h-11! px-5! text-sm">
        Não
      </button>
    </div>
  )
}
