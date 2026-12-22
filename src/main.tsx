import '@fontsource-variable/archivo/standard.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { lerTudo } from './data/bd'
import { ProvedorDados } from './state/dados'

const raiz = document.getElementById('root')!

// O ecrã de arranque do index.html fica visível até os dados locais estarem lidos.
lerTudo()
  .then((iniciais) =>
    createRoot(raiz).render(
      <StrictMode>
        <ProvedorDados iniciais={iniciais}>
          <App />
        </ProvedorDados>
      </StrictMode>,
    ),
  )
  .catch(() => {
    raiz.textContent = 'Não consegui abrir os dados guardados neste telemóvel. Fecha a app e volta a abrir.'
    raiz.style.padding = '4rem 1.5rem'
  })

// Pede ao telemóvel para não limpar os dados quando faltar espaço.
void navigator.storage?.persist?.().catch(() => false)
