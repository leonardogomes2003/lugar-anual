import { useEffect, useState } from 'react'
import { Avisos } from './components/Avisos'
import { BarraInferior, SEPARADORES, type Separador } from './components/BarraInferior'
import { Cabecalho } from './components/Cabecalho'
import { Dashboard } from './features/dashboard/Dashboard'
import { Definicoes } from './features/definicoes/Definicoes'
import { Estatisticas } from './features/estatisticas/Estatisticas'
import { FichaJogo } from './features/jogos/FichaJogo'
import { FormularioJogo } from './features/jogos/FormularioJogo'
import { Jogos } from './features/jogos/Jogos'
import { useDados } from './state/dados'

type Folha = { tipo: 'ficha'; id: string } | { tipo: 'formulario'; id: string | null } | null

const separadorDoEndereco = (): Separador =>
  SEPARADORES.find((s) => s.id === location.hash.slice(1))?.id ?? 'dashboard'

export function App() {
  const { todosOsJogos } = useDados()
  const [separador, setSeparador] = useState(separadorDoEndereco)
  const [folha, setFolha] = useState<Folha>(null)
  const jogo = folha?.id ? todosOsJogos.find((j) => j.id === folha.id) : undefined

  const abrirJogo = (id: string) => setFolha({ tipo: 'ficha', id })
  const fechar = () => setFolha(null)

  useEffect(() => {
    history.replaceState(null, '', `#${separador}`)
    if (separador !== 'jogos') scrollTo(0, 0)
  }, [separador])

  return (
    <div className="mx-auto max-w-md">
      <Cabecalho />
      <main className="px-4 pt-2 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        {separador === 'dashboard' && <Dashboard abrirJogo={abrirJogo} abrirConta={() => setSeparador('definicoes')} />}
        {separador === 'jogos' && (
          <Jogos abrirJogo={abrirJogo} adicionar={() => setFolha({ tipo: 'formulario', id: null })} />
        )}
        {separador === 'estatisticas' && <Estatisticas abrirJogo={abrirJogo} />}
        {separador === 'definicoes' && <Definicoes />}
      </main>
      <Avisos />
      <BarraInferior ativo={separador} mudar={setSeparador} />

      {folha?.tipo === 'ficha' && jogo && (
        <FichaJogo
          key={jogo.id}
          jogo={jogo}
          fechar={fechar}
          editar={() => setFolha({ tipo: 'formulario', id: jogo.id })}
        />
      )}
      {folha?.tipo === 'formulario' && (
        <FormularioJogo jogo={jogo} fechar={fechar} aoGuardar={(id) => (jogo ? abrirJogo(id) : fechar())} />
      )}
    </div>
  )
}
