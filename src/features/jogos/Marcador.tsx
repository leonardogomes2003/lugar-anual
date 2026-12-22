import { desfecho, temResultado } from '../../domain/jogo'
import type { Jogo } from '../../domain/tipos'

/** As duas equipas pela ordem oficial (quem joga em casa vem primeiro), com os golos à direita. */
export function Marcador({ jogo, grande = false }: { jogo: Jogo; grande?: boolean }) {
  const porto = { nome: 'FC Porto', golos: jogo.golosPorto, penaltis: jogo.penaltisPorto, nosso: true }
  const rival = { nome: jogo.adversario, golos: jogo.golosAdversario, penaltis: jogo.penaltisAdversario, nosso: false }
  const equipas = jogo.local === 'fora' ? [rival, porto] : [porto, rival]
  return (
    <div className={grande ? 'text-2xl' : 'text-base'}>
      {equipas.map((e) => (
        <p key={e.nosso ? 'porto' : 'rival'} className="flex items-baseline gap-2 leading-snug">
          <span className={`min-w-0 flex-1 ${grande ? '' : 'truncate'} ${e.nosso ? 'font-bold' : 'text-nevoa'}`}>{e.nome}</span>
          {temResultado(jogo) && (
            <span className={`numeros ${e.nosso ? '' : 'text-nevoa'}`}>
              {e.penaltis !== null && <span className="mr-1 text-[0.75em] font-normal">({e.penaltis} g.p.)</span>}
              {e.golos}
            </span>
          )}
        </p>
      ))}
    </div>
  )
}

const NOMES = { V: 'Vitória', E: 'Empate', D: 'Derrota' }
const CORES = {
  V: 'bg-azul text-white',
  E: 'bg-linha text-branco',
  D: 'border border-alerta/60 text-alerta',
}

export function Desfecho({ jogo }: { jogo: Jogo }) {
  const d = desfecho(jogo)
  return d ? (
    <span role="img" aria-label={NOMES[d]} className={`grid size-6 shrink-0 place-items-center rounded-md text-xs font-bold ${CORES[d]}`}>
      {d}
    </span>
  ) : null
}
