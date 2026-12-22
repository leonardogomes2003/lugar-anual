import { Download } from 'lucide-react'
import { useState } from 'react'
import { criarBackup, entregarFicheiro, lerBackup, type Backup } from '../../data/backup'
import { lerTodasAsFotos } from '../../data/bd'
import { hojeIso } from '../../domain/epoca'
import { plural } from '../../domain/formatos'
import { useDados } from '../../state/dados'
import { BotaoFicheiro, Seccao } from './Definicoes'

export function SeccaoBackup() {
  const { conta, todosOsJogos, definicoes, alterarDefinicoes, restaurar } = useDados()
  const [porConfirmar, setPorConfirmar] = useState<Backup | null>(null)
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean } | null>(null)

  async function tentar(acao: () => Promise<string | null>) {
    setMensagem(null)
    try {
      const texto = await acao()
      setMensagem(texto ? { texto, erro: false } : null)
    } catch (e) {
      setMensagem({ texto: e instanceof Error ? e.message : 'Algo falhou. Tenta outra vez.', erro: true })
    }
  }

  const exportar = () =>
    tentar(async () => {
      const exportadoEm = new Date().toISOString()
      const conteudo = await criarBackup({ jogos: todosOsJogos, fotos: await lerTodasAsFotos(), definicoes, exportadoEm })
      if (!(await entregarFicheiro(`lugar-anual-${hojeIso()}.json`, conteudo))) return null
      alterarDefinicoes({ ultimoBackup: exportadoEm })
      return 'Backup criado.'
    })

  const escolher = (ficheiro: File) =>
    tentar(async () => {
      setPorConfirmar(lerBackup(await ficheiro.text()))
      return null
    })

  const confirmar = (backup: Backup) =>
    tentar(async () => {
      await restaurar(backup)
      setPorConfirmar(null)
      return 'Backup recuperado.'
    })

  return (
    <Seccao titulo="Backup">
      <p className="text-sm text-nevoa">
        {conta
          ? 'Os dados também estão na tua conta. Um backup dá-te uma cópia em ficheiro.'
          : 'Os dados existem só neste telemóvel. Se o perderes ou limpares o browser, só um backup os traz de volta.'}{' '}
        {definicoes.ultimoBackup
          ? `Último backup: ${new Date(definicoes.ultimoBackup).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })}.`
          : 'Ainda não fizeste nenhum.'}
      </p>
      <button type="button" onClick={() => void exportar()} className="botao botao-principal w-full">
        <Download size={18} aria-hidden /> Exportar backup
      </button>

      {porConfirmar ? (
        <div className="space-y-3 rounded-xl bg-noite p-4">
          <p className="text-sm">
            Este backup tem {plural(porConfirmar.jogos.length, 'jogo', 'jogos')} e {plural(porConfirmar.fotos.length, 'foto', 'fotos')}.
            Vai substituir tudo o que está agora na app{conta && ' e na tua conta'}.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setPorConfirmar(null)} className="botao botao-secundario">
              Cancelar
            </button>
            <button type="button" onClick={() => void confirmar(porConfirmar)} className="botao botao-principal">
              Substituir
            </button>
          </div>
        </div>
      ) : (
        <BotaoFicheiro nome="Importar backup" escolher={(f) => void escolher(f)} />
      )}
      <p role="status" className={`text-sm font-semibold empty:hidden ${mensagem?.erro ? 'text-alerta' : 'text-ouro'}`}>
        {mensagem?.texto}
      </p>
    </Seccao>
  )
}
