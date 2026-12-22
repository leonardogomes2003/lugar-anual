import { useState } from 'react'
import { CampoEuros } from '../../components/Campos'
import { formatarEuros, plural } from '../../domain/formatos'
import { jaComecou } from '../../domain/jogo'
import { useDados } from '../../state/dados'
import { CarregarCalendario } from '../definicoes/CarregarCalendario'
import { LinhaJogo } from '../jogos/LinhaJogo'
import { BarraBreakEven } from './BarraBreakEven'

export function Dashboard({ abrirJogo, abrirConta }: { abrirJogo: (id: string) => void; abrirConta: () => void }) {
  const [verTodos, setVerTodos] = useState(false)
  const { jogos, valorLugar, financas: f, hoje } = useDados()
  if (!valorLugar) return <PrimeirosPassos abrirConta={abrirConta} />

  const proximo = jogos.find((j) => j.local === 'casa' && (j.data === hoje ? j.golosPorto === null : !jaComecou(j, hoje)))
  const porResolver = [...f.porMarcar, ...f.semPreco]

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Dashboard</h1>
      <section className="rounded-2xl bg-bancada p-5">
        <Saldo />
        <div className="mt-5">
          <BarraBreakEven financas={f} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4">
        <section className="rounded-2xl bg-bancada p-5">
          <h2 className="text-sm font-semibold">Custo por jogo</h2>
          <p className="numeros mt-2 text-3xl">{f.custoPorJogo === null ? '–' : formatarEuros(f.custoPorJogo)}</p>
          <p className="mt-1 text-sm text-nevoa">{f.jogosFui ? `em ${plural(f.jogosFui, 'jogo', 'jogos')}` : 'ainda sem jogos'}</p>
        </section>
        <section className="rounded-2xl bg-bancada p-5">
          <h2 className="text-sm font-semibold">Deixado na mesa</h2>
          <p className={`numeros mt-2 text-3xl ${f.deixadoNaMesa ? 'text-alerta' : ''}`}>{formatarEuros(f.deixadoNaMesa)}</p>
          <p className="mt-1 text-sm text-nevoa">
            {f.jogosFalhados ? `em ${plural(f.jogosFalhados, 'falta', 'faltas')}` : 'nenhuma falta'}
          </p>
        </section>
      </div>

      {porResolver.length > 0 && (
        <section>
          <h2 className="mt-6 mb-2 font-bold">Por preencher</h2>
          <div className="space-y-2">
            {porResolver.slice(0, verTodos ? undefined : 3).map((j) => (
              <LinhaJogo key={j.id} jogo={j} abrir={abrirJogo} comMes />
            ))}
          </div>
          {!verTodos && porResolver.length > 3 && (
            <button type="button" onClick={() => setVerTodos(true)} className="botao botao-secundario mt-2 w-full">
              {porResolver.length === 4 ? 'Ver mais um' : `Ver os outros ${porResolver.length - 3}`}
            </button>
          )}
        </section>
      )}

      {proximo && (
        <section>
          <h2 className="mt-6 mb-2 font-bold">Próximo jogo no Dragão</h2>
          <LinhaJogo jogo={proximo} abrir={abrirJogo} comMes />
        </section>
      )}
      {jogos.length === 0 && <CarregarCalendario />}
    </div>
  )
}

function Saldo() {
  const { financas: f } = useDados()
  if (f.saldo >= 0) {
    return (
      <>
        <h2 className="text-sm font-semibold">{f.saldo ? 'Já poupaste' : 'O Lugar Anual está pago'}</h2>
        <p className="numeros mt-1 text-6xl text-ouro">{formatarEuros(f.saldo)}</p>
        <p className="mt-2 text-sm text-nevoa">O Lugar Anual já se pagou. Daqui para a frente é tudo lucro.</p>
      </>
    )
  }
  return (
    <>
      <h2 className="text-sm font-semibold">Para o Lugar Anual se pagar, faltam</h2>
      <p className="numeros mt-1 text-6xl">{formatarEuros(-f.saldo)}</p>
      <p className="mt-2 text-sm text-nevoa">
        {f.jogosParaPagar === null
          ? 'Marca os jogos a que foste e o preço do bilhete para a barra avançar.'
          : `Ao preço médio dos teus jogos, ${f.jogosParaPagar === 1 ? 'falta mais um jogo' : `faltam mais ${f.jogosParaPagar} jogos`}.`}
      </p>
    </>
  )
}

function PrimeirosPassos({ abrirConta }: { abrirConta: () => void }) {
  const { conta, epoca, jogos, definicoes, alterarDefinicoes } = useDados()
  const [valor, setValor] = useState<number | null>(null)
  return (
    <div className="space-y-6 py-4">
      <div>
        <h1 className="text-3xl leading-tight font-bold text-balance">Quanto pagaste pelo Lugar Anual {epoca}?</h1>
        <p className="mt-2 text-nevoa">{conta ? 'Fica guardado na tua conta.' : 'Fica tudo guardado só neste telemóvel.'}</p>
      </div>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (valor) alterarDefinicoes({ valorLugar: { ...definicoes.valorLugar, [epoca]: valor } })
        }}
      >
        <CampoEuros nome="Valor pago" valor={valor} mudar={setValor} />
        <button type="submit" disabled={!valor} className="botao botao-principal w-full">
          Guardar valor
        </button>
      </form>
      {jogos.length === 0 && <CarregarCalendario />}
      {!conta && (
        <button type="button" onClick={abrirConta} className="botao w-full text-azul-claro">
          Já tenho conta
        </button>
      )}
    </div>
  )
}
