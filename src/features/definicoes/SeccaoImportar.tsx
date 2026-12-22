import { useState } from 'react'
import { Campo } from '../../components/Campos'
import { FONTES, obterDeFicheiro, obterDeUrl } from '../../data/sources'
import { useDados } from '../../state/dados'
import { BotaoFicheiro, Seccao } from './Definicoes'
import { useImportacao } from './useImportacao'

export function SeccaoImportar() {
  const { epoca } = useDados()
  const { ocupado, mensagem, importar } = useImportacao()
  const [url, setUrl] = useState('')

  return (
    <Seccao titulo="Atualizar jogos">
      <p className="text-sm text-nevoa">Atualiza datas e resultados. A tua presença, os preços e o diário nunca são alterados.</p>
      {FONTES.map((fonte) => (
        <button
          key={fonte.id}
          type="button"
          disabled={ocupado}
          onClick={() => void importar(() => fonte.obter(epoca))}
          className="botao-secundario block w-full rounded-xl px-4 py-3 text-left disabled:opacity-50"
        >
          <span className="block font-semibold">{fonte.nome}</span>
          <span className="mt-0.5 block text-sm text-nevoa">{fonte.descricao}</span>
        </button>
      ))}
      <BotaoFicheiro
        nome="Escolher ficheiro de jogos (.json)"
        desativado={ocupado}
        escolher={(f) => void importar(() => obterDeFicheiro(f))}
      />
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          void importar(() => obterDeUrl(url.trim()))
        }}
      >
        <Campo nome="Endereço de um JSON">
          {(id) => (
            <input
              id={id}
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://"
              className="campo"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          )}
        </Campo>
        <button type="submit" disabled={ocupado || !url.trim()} className="botao botao-secundario w-full">
          Importar do endereço
        </button>
      </form>
      <p role="status" className={`text-sm font-semibold empty:hidden ${mensagem?.erro ? 'text-alerta' : 'text-ouro'}`}>
        {ocupado ? 'A importar…' : mensagem?.texto}
      </p>
    </Seccao>
  )
}
