import { useState } from 'react'
import { Campo, Estrelas } from '../../components/Campos'
import type { Diario, Jogo } from '../../domain/tipos'
import { useDados } from '../../state/dados'
import { Fotos } from './Fotos'

const TEXTOS = [
  { chave: 'comQuem', nome: 'Com quem fui' },
  { chave: 'marcadores', nome: 'Quem marcou os golos' },
  { chave: 'notas', nome: 'Notas' },
] as const

export function DiarioEstadio({ jogo }: { jogo: Jogo }) {
  const { alterarJogo } = useDados()
  const { diario } = jogo
  const mudar = (mudancas: Partial<Diario>) => alterarJogo(jogo.id, { diario: { ...diario, ...mudancas } })

  // Campos que a app já não pede. Só aparecem nos jogos em que tinham sido preenchidos,
  // e ficam à vista até fechar a ficha, mesmo que se apague o texto.
  const [antigos] = useState(() => ({
    exibicao: diario.exibicao > 0,
    textos: TEXTOS.filter((t) => diario[t.chave]),
  }))

  return (
    <section className="space-y-4 border-t border-linha pt-4">
      <p className="text-sm text-nevoa">Se quiseres</p>
      <Estrelas nome="Ambiente" valor={diario.ambiente} mudar={(ambiente) => mudar({ ambiente })} />
      {antigos.exibicao && (
        <Estrelas nome="Exibição" valor={diario.exibicao} mudar={(exibicao) => mudar({ exibicao })} />
      )}
      {antigos.textos.map(({ chave, nome }) => (
        <Campo key={chave} nome={nome}>
          {(id) => (
            <textarea
              id={id}
              rows={chave === 'notas' ? 3 : 1}
              className="campo"
              value={diario[chave]}
              onChange={(e) => mudar({ [chave]: e.target.value })}
            />
          )}
        </Campo>
      ))}
      <Fotos jogoId={jogo.id} />
    </section>
  )
}
