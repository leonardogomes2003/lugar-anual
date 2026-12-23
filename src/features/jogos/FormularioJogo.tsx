import { useState } from 'react'
import { Campo, CampoEuros, Interruptor, Segmentos } from '../../components/Campos'
import { Folha } from '../../components/Folha'
import { dataValida, horaValida, par } from '../../data/validar'
import { epocaDe } from '../../domain/epoca'
import { COMPETICOES, novoJogo, type Competicao, type DadosJogo, type Jogo, type Local } from '../../domain/tipos'
import { useDados } from '../../state/dados'

interface Props {
  /** Sem jogo, cria um novo. */
  jogo?: Jogo
  fechar: () => void
  aoGuardar: (id: string) => void
}

const texto = (n: number | null | undefined) => (n == null ? '' : String(n))
const numero = (t: string) => (/^\d{1,2}$/.test(t) ? Number(t) : null)

export function FormularioJogo({ jogo, fechar, aoGuardar }: Props) {
  const { guardarJogo, apagarJogo, todosOsJogos, hoje, epoca } = useDados()
  const [adversario, setAdversario] = useState(jogo?.adversario ?? '')
  const [competicao, setCompeticao] = useState<Competicao>(jogo?.competicao ?? 'liga')
  const [local, setLocal] = useState<Local>(jogo?.local ?? 'casa')
  const [data, setData] = useState(jogo?.data ?? hoje)
  const [hora, setHora] = useState(jogo?.hora ?? '')
  const [porConfirmar, setPorConfirmar] = useState(jogo?.dataPorConfirmar ?? false)
  const [golos, setGolos] = useState([texto(jogo?.golosPorto), texto(jogo?.golosAdversario)])
  const [penaltis, setPenaltis] = useState([texto(jogo?.penaltisPorto), texto(jogo?.penaltisAdversario)])
  const [incluidoNoLugar, setIncluidoNoLugar] = useState(jogo?.incluidoNoLugar ?? true)
  const [custoExtra, setCustoExtra] = useState(jogo?.custoExtra ?? null)
  const [erro, setErro] = useState('')
  const [aApagar, setAApagar] = useState(false)

  const [gp, ga] = golos.map(numero)
  const podeTerPenaltis = competicao !== 'liga' && gp !== null && gp === ga
  const adversarios = [...new Set(todosOsJogos.map((j) => j.adversario))].sort((a, b) => a.localeCompare(b, 'pt'))

  function guardar() {
    if (!adversario.trim()) return setErro('Falta o adversário.')
    if (!dataValida(data)) return setErro('Falta a data do jogo.')
    if ((gp === null) !== (ga === null)) return setErro('Preenche os golos das duas equipas, ou deixa ambos vazios.')
    const [golosPorto, golosAdversario] = par(gp, ga)
    const [penaltisPorto, penaltisAdversario] = podeTerPenaltis ? par(...(penaltis.map(numero) as [unknown, unknown])) : [null, null]
    const dados: DadosJogo = {
      adversario: adversario.trim(),
      competicao,
      local,
      data,
      hora: horaValida(hora) ? hora : null,
      dataPorConfirmar: porConfirmar,
      golosPorto,
      golosAdversario,
      penaltisPorto,
      penaltisAdversario,
    }
    const guardado = { ...(jogo ?? novoJogo(dados)), ...dados, incluidoNoLugar, custoExtra }
    guardarJogo(guardado)
    aoGuardar(guardado.id)
  }

  return (
    <Folha titulo={jogo ? 'Editar jogo' : 'Adicionar jogo'} fechar={fechar} fecharAoTocarFora={false}>
      <form
        className="space-y-5"
        noValidate
        onChange={() => setErro('')}
        onSubmit={(e) => {
          e.preventDefault()
          guardar()
        }}
      >
        <Campo nome="Adversário">
          {(id) => (
            <>
              <input
                id={id}
                className="campo"
                list="adversarios"
                autoComplete="off"
                value={adversario}
                onChange={(e) => setAdversario(e.target.value)}
              />
              <datalist id="adversarios">
                {adversarios.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </>
          )}
        </Campo>

        <Segmentos
          nome="Local"
          valor={local}
          mudar={setLocal}
          opcoes={[
            { valor: 'casa', nome: 'Casa' },
            { valor: 'fora', nome: 'Fora' },
            { valor: 'neutro', nome: 'Neutro' },
          ]}
        />

        <Campo nome="Competição">
          {(id) => (
            <select id={id} className="campo" value={competicao} onChange={(e) => setCompeticao(e.target.value as Competicao)}>
              {Object.entries(COMPETICOES).map(([valor, { nome }]) => (
                <option key={valor} value={valor}>
                  {nome}
                </option>
              ))}
            </select>
          )}
        </Campo>

        <div>
          <div className="grid grid-cols-[3fr_2fr] gap-3">
            <Campo nome="Data">
              {(id) => <input id={id} type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} />}
            </Campo>
            <Campo nome="Hora">
              {(id) => <input id={id} type="time" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} />}
            </Campo>
          </div>
          {dataValida(data) && epocaDe(data) !== epoca && (
            <p className="mt-2 text-sm text-ouro">Com esta data, o jogo fica na época {epocaDe(data)}.</p>
          )}
          <Interruptor nome="Data por confirmar" ligado={porConfirmar} mudar={setPorConfirmar} />
        </div>

        <ParDeNumeros titulo="Resultado" adversario={adversario} valores={golos} mudar={setGolos} />
        {podeTerPenaltis && (
          <ParDeNumeros titulo="Penáltis (se houve)" adversario={adversario} valores={penaltis} mudar={setPenaltis} />
        )}

        {local === 'casa' && (
          <div>
            <Interruptor nome="Incluído no Lugar Anual" ligado={incluidoNoLugar} mudar={setIncluidoNoLugar} />
            {!incluidoNoLugar && (
              <CampoEuros
                nome="Custo extra que paguei"
                valor={custoExtra}
                mudar={setCustoExtra}
                ajuda="Soma ao custo do Lugar Anual se fores ao jogo."
              />
            )}
          </div>
        )}

        {erro && <p role="alert" className="text-sm font-semibold text-alerta">{erro}</p>}
        <button type="submit" className="botao botao-principal w-full">
          Guardar jogo
        </button>
        {jogo &&
          (aApagar ? (
            <div className="space-y-3 rounded-xl bg-noite p-4">
              <p className="text-sm">Apagar este jogo, com o diário e as fotos? Não dá para voltar atrás.</p>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setAApagar(false)} className="botao botao-secundario">
                  Manter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    apagarJogo(jogo.id)
                    fechar()
                  }}
                  className="botao border border-alerta/60 text-alerta"
                >
                  Apagar jogo
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setAApagar(true)} className="botao w-full text-alerta">
              Apagar jogo
            </button>
          ))}
      </form>
    </Folha>
  )
}

function ParDeNumeros(props: { titulo: string; adversario: string; valores: string[]; mudar: (v: string[]) => void }) {
  const { valores, mudar } = props
  const equipas = ['FC Porto', props.adversario.trim() || 'Adversário']
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{props.titulo}</legend>
      <div className="grid grid-cols-2 gap-3">
        {equipas.map((equipa, i) => (
          <label key={i} className="text-sm text-nevoa">
            <span className="mb-1 block truncate">{equipa}</span>
            <input
              className="campo numeros text-center text-2xl!"
              inputMode="numeric"
              maxLength={2}
              autoComplete="off"
              value={valores[i]}
              onChange={(e) => {
                const limpo = e.target.value.replace(/\D/g, '')
                mudar(valores.map((v, k) => (k === i ? limpo : v)))
              }}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
