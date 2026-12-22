import { Pencil } from 'lucide-react'
import { CampoEuros, Interruptor, Segmentos } from '../../components/Campos'
import { Folha } from '../../components/Folha'
import { dataLonga, formatarEuros } from '../../domain/formatos'
import { precoSugerido } from '../../domain/financas'
import { jaComecou, temResultado } from '../../domain/jogo'
import { COMPETICOES, LOCAIS, type Jogo } from '../../domain/tipos'
import { useDados } from '../../state/dados'
import { DiarioEstadio } from './DiarioEstadio'
import { Marcador } from './Marcador'

export function FichaJogo({ jogo, fechar, editar }: { jogo: Jogo; fechar: () => void; editar: () => void }) {
  const { hoje } = useDados()
  const passou = jaComecou(jogo, hoje)
  return (
    <Folha titulo={COMPETICOES[jogo.competicao].nome} fechar={fechar}>
      <Marcador jogo={jogo} grande />
      <p className="mt-2 text-sm text-nevoa">
        <span className="inline-block first-letter:uppercase">{dataLonga(jogo.data)}</span>
        {jogo.hora && `, ${jogo.hora}`}
        {jogo.dataPorConfirmar && ' (por confirmar)'}. {LOCAIS[jogo.local]}.
      </p>
      <button type="button" onClick={editar} className="botao botao-secundario mt-4 w-full">
        <Pencil size={18} aria-hidden />
        {passou && !temResultado(jogo) ? 'Pôr resultado' : 'Editar jogo'}
      </button>
      {jogo.local === 'casa' && <LugarAnualDoJogo jogo={jogo} passou={passou} />}
    </Folha>
  )
}

function LugarAnualDoJogo({ jogo, passou }: { jogo: Jogo; passou: boolean }) {
  const { alterarJogo, jogos } = useDados()
  const mudar = (mudancas: Partial<Jogo>) => alterarJogo(jogo.id, mudancas)
  const sugestao = jogo.precoBilhete === null ? precoSugerido(jogos, jogo) : null

  return (
    <div className="mt-6 space-y-5">
      {passou ? (
        <div>
          <p className="mb-1.5 text-sm font-semibold">Fui ao estádio</p>
          <Segmentos
            nome="Fui ao estádio"
            valor={jogo.fui}
            mudar={(fui) => mudar({ fui })}
            opcoes={[
              { valor: true, nome: 'Sim' },
              { valor: false, nome: 'Não' },
            ]}
          />
        </div>
      ) : (
        <p className="text-sm text-nevoa">Podes marcar a presença a partir do dia do jogo.</p>
      )}

      <CampoEuros
        nome="Preço do bilhete individual no meu setor"
        valor={jogo.precoBilhete}
        mudar={(precoBilhete) => mudar({ precoBilhete })}
        ajuda={
          sugestao !== null && (
            <button
              type="button"
              onClick={() => mudar({ precoBilhete: sugestao })}
              className="min-h-11 rounded-full border border-linha px-4 font-semibold text-azul-claro"
            >
              Usar {formatarEuros(sugestao)}, o último nesta prova
            </button>
          )
        }
      />

      <div>
        <Interruptor
          nome="Incluído no Lugar Anual"
          ligado={jogo.incluidoNoLugar}
          mudar={(incluidoNoLugar) => mudar({ incluidoNoLugar })}
        />
        {!jogo.incluidoNoLugar && (
          <CampoEuros
            nome="Custo extra que paguei"
            valor={jogo.custoExtra}
            mudar={(custoExtra) => mudar({ custoExtra })}
            ajuda="Soma ao custo do Lugar Anual se fores ao jogo."
          />
        )}
      </div>

      {passou && jogo.fui && <DiarioEstadio jogo={jogo} />}
    </div>
  )
}
