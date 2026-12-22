import { useState } from 'react'
import { plural } from '../../domain/formatos'
import type { DadosJogo } from '../../domain/tipos'
import { useDados } from '../../state/dados'

/** Corre uma importação e guarda a mensagem a mostrar no fim. */
export function useImportacao() {
  const { importarJogos } = useDados()
  const [ocupado, setOcupado] = useState(false)
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean } | null>(null)

  async function importar(obter: () => Promise<DadosJogo[]>) {
    setOcupado(true)
    setMensagem(null)
    try {
      const { novos, atualizados } = await importarJogos(await obter())
      const texto =
        novos || atualizados
          ? `${plural(novos, 'jogo novo', 'jogos novos')} e ${plural(atualizados, 'atualizado', 'atualizados')}.`
          : 'Já estava tudo atualizado.'
      setMensagem({ texto, erro: false })
    } catch (e) {
      setMensagem({ texto: e instanceof Error ? e.message : 'Não consegui importar os jogos.', erro: true })
    } finally {
      setOcupado(false)
    }
  }
  return { ocupado, mensagem, importar }
}
