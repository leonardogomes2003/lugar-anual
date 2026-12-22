import { Campo, Estrelas } from '../../components/Campos'
import type { Diario, Jogo } from '../../domain/tipos'
import { useDados } from '../../state/dados'
import { Fotos } from './Fotos'

export function DiarioEstadio({ jogo }: { jogo: Jogo }) {
  const { alterarJogo } = useDados()
  const { diario } = jogo
  const mudar = (mudancas: Partial<Diario>) => alterarJogo(jogo.id, { diario: { ...diario, ...mudancas } })

  return (
    <section className="space-y-5 border-t border-linha pt-5">
      <div>
        <h3 className="text-lg font-bold">Diário de estádio</h3>
        <p className="text-sm text-nevoa">Tudo opcional. Fica guardado à medida que escreves.</p>
      </div>
      <div className="space-y-1">
        <Estrelas nome="Ambiente" valor={diario.ambiente} mudar={(ambiente) => mudar({ ambiente })} />
        <Estrelas nome="Exibição" valor={diario.exibicao} mudar={(exibicao) => mudar({ exibicao })} />
      </div>
      <Campo nome="Com quem fui">
        {(id) => (
          <input id={id} className="campo" value={diario.comQuem} onChange={(e) => mudar({ comQuem: e.target.value })} />
        )}
      </Campo>
      <Campo nome="Quem marcou os golos">
        {(id) => (
          <input id={id} className="campo" value={diario.marcadores} onChange={(e) => mudar({ marcadores: e.target.value })} />
        )}
      </Campo>
      <Campo nome="Notas">
        {(id) => (
          <textarea id={id} rows={3} className="campo" value={diario.notas} onChange={(e) => mudar({ notas: e.target.value })} />
        )}
      </Campo>
      <Fotos jogoId={jogo.id} />
    </section>
  )
}
