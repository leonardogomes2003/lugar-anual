import { calcularFatorLeo, percentagem, type Registo } from '../../domain/estatisticas'
import { formatarEuros, plural } from '../../domain/formatos'
import { fuiAoEstadio, notaMedia } from '../../domain/jogo'
import type { Jogo } from '../../domain/tipos'
import { useDados } from '../../state/dados'
import { LinhaJogo } from '../jogos/LinhaJogo'

export function Estatisticas({ abrirJogo }: { abrirJogo: (id: string) => void }) {
  const { jogos, financas } = useDados()
  const { comigo, semMim, melhor, pior } = calcularFatorLeo(jogos)
  const semResultado = jogos.filter(fuiAoEstadio).length - comigo.jogos

  if (!comigo.jogos) {
    return (
      <>
        <h1 className="text-3xl font-bold">O Fator Leo</h1>
        <p className="mt-3 text-nevoa">
          Marca um jogo em casa com "Fui ao estádio" e põe o resultado. As tuas estatísticas aparecem aqui.
        </p>
      </>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold">O Fator Leo</h1>
        <p className="mt-1 text-nevoa">
          {plural(comigo.jogos, 'jogo visto', 'jogos vistos')} no Dragão
          {semResultado > 0 && ` (e ${semResultado} sem resultado)`}
        </p>
      </div>

      <section className="rounded-2xl bg-bancada p-5">
        <Desfechos registo={comigo} />
        {semMim.jogos > 0 && (
          <p className="mt-5 border-t border-linha pt-4 text-sm text-nevoa">
            {semMim.jogos === 1 ? 'No único jogo' : `Nos ${semMim.jogos} jogos`} da época em que não estiveste, em casa ou fora, o Porto ganhou{' '}
            <strong className="text-branco">{percentagem(semMim.vitorias, semMim.jogos)}%</strong>.
          </p>
        )}
      </section>

      <section className="rounded-2xl bg-bancada p-5">
        <h2 className="text-sm font-semibold">Golos ao vivo</h2>
        <dl className="mt-2 grid grid-cols-2">
          <Numero nome="marcados" valor={String(comigo.golosMarcados)} />
          <Numero nome="sofridos" valor={String(comigo.golosSofridos)} apagado />
        </dl>
        {comigo.golosMarcados > 0 && financas.custoTotal > 0 && (
          <p className="mt-3 text-sm text-nevoa">
            Cada golo do Porto ao vivo ficou-te por {formatarEuros(financas.custoTotal / comigo.golosMarcados)}.
          </p>
        )}
      </section>

      {melhor ? (
        <>
          <JogoDaEpoca titulo="Melhor jogo" jogo={melhor} abrir={abrirJogo} />
          {pior && <JogoDaEpoca titulo="Pior jogo" jogo={pior} abrir={abrirJogo} />}
        </>
      ) : (
        <p className="text-sm text-nevoa">Dá estrelas ao Ambiente e à Exibição num jogo para veres aqui o melhor e o pior da época.</p>
      )}
    </div>
  )
}

const LINHAS = [
  { chave: 'vitorias', nome: 'Vitórias', cor: 'bg-azul' },
  { chave: 'empates', nome: 'Empates', cor: 'bg-nevoa' },
  { chave: 'derrotas', nome: 'Derrotas', cor: 'bg-alerta' },
] as const

function Desfechos({ registo }: { registo: Registo }) {
  return (
    <>
      <div aria-hidden className="flex h-9 gap-0.5 overflow-hidden rounded-lg">
        {LINHAS.map(({ chave, cor }) =>
          registo[chave] ? <span key={chave} className={cor} style={{ flexGrow: registo[chave] }} /> : null,
        )}
      </div>
      <dl className="mt-4 grid grid-cols-3">
        {LINHAS.map(({ chave, nome, cor }) => (
          <div key={chave}>
            <dt className="flex items-center gap-1.5 text-sm text-nevoa">
              <span aria-hidden className={`size-2.5 rounded-sm ${cor}`} />
              {nome}
            </dt>
            <dd>
              <span className="numeros text-4xl">{percentagem(registo[chave], registo.jogos)}%</span>
              <span className="block text-sm text-nevoa">{plural(registo[chave], 'jogo', 'jogos')}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function Numero({ nome, valor, apagado = false }: { nome: string; valor: string; apagado?: boolean }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-nevoa">{nome}</dt>
      <dd className={`numeros text-5xl ${apagado ? 'text-nevoa' : ''}`}>{valor}</dd>
    </div>
  )
}

function JogoDaEpoca({ titulo, jogo, abrir }: { titulo: string; jogo: Jogo; abrir: (id: string) => void }) {
  const nota = notaMedia(jogo) ?? 0
  return (
    <section>
      <h2 className="mt-6 mb-2 flex items-baseline justify-between font-bold">
        {titulo}
        <span className="text-sm font-semibold text-ouro">{nota.toLocaleString('pt-PT')} em 5 estrelas</span>
      </h2>
      <LinhaJogo jogo={jogo} abrir={abrir} comMes />
    </section>
  )
}
