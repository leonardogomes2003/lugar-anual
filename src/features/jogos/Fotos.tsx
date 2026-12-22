import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Folha } from '../../components/Folha'
import { apagarFoto, guardarFoto, lerFotos } from '../../data/bd'
import { comprimirFoto } from '../../data/fotos'
import { useDados } from '../../state/dados'
import { MAX_FOTOS, novoId, type Foto } from '../../domain/tipos'

export function Fotos({ jogoId }: { jogoId: string }) {
  const { agendarSync } = useDados()
  const [fotos, setFotos] = useState<Foto[]>([])
  const [aberta, setAberta] = useState<Foto | null>(null)
  const [aGuardar, setAGuardar] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    lerFotos(jogoId).then(setFotos, () => setErro('Não consegui ler as fotos deste jogo.'))
  }, [jogoId])

  async function adicionar(ficheiros: File[]) {
    setErro('')
    setAGuardar(true)
    try {
      for (const ficheiro of ficheiros.slice(0, MAX_FOTOS - fotos.length)) {
        const foto = { id: novoId(), jogoId, imagem: await comprimirFoto(ficheiro) }
        await guardarFoto(foto)
        agendarSync()
        setFotos((f) => [...f, foto])
      }
    } catch {
      setErro('Não consegui guardar esta foto. Experimenta outra ou verifica o espaço livre.')
    } finally {
      setAGuardar(false)
    }
  }

  async function apagar(foto: Foto) {
    setAberta(null)
    try {
      await apagarFoto(foto.id)
      agendarSync()
      setFotos((f) => f.filter((x) => x.id !== foto.id))
    } catch {
      setErro('Não consegui apagar a foto.')
    }
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">Fotos do dia</p>
      <div className="grid grid-cols-2 gap-3">
        {fotos.map((f, i) => (
          <button key={f.id} type="button" aria-label={`Ver foto ${i + 1}`} onClick={() => setAberta(f)}>
            <Imagem foto={f} className="aspect-square w-full rounded-xl object-cover" />
          </button>
        ))}
        {fotos.length < MAX_FOTOS && (
          <label className="grid aspect-square place-content-center justify-items-center gap-2 rounded-xl border border-dashed border-linha text-sm font-semibold text-nevoa focus-within:outline-2 focus-within:outline-azul-claro">
            <ImagePlus aria-hidden />
            {aGuardar ? 'A guardar…' : 'Juntar foto'}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={aGuardar}
              className="sr-only"
              onChange={(e) => {
                const ficheiros = [...(e.target.files ?? [])]
                e.target.value = ''
                void adicionar(ficheiros)
              }}
            />
          </label>
        )}
      </div>
      {erro && <p role="alert" className="mt-2 text-sm text-alerta">{erro}</p>}

      {aberta && (
        <Folha titulo="Foto do dia" fechar={() => setAberta(null)}>
          <Imagem foto={aberta} className="mx-auto max-h-[65dvh] rounded-xl object-contain" />
          <button type="button" onClick={() => void apagar(aberta)} className="botao mt-4 w-full text-alerta">
            <Trash2 size={18} aria-hidden /> Apagar foto
          </button>
        </Folha>
      )}
    </div>
  )
}

function Imagem({ foto, className }: { foto: Foto; className: string }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const novo = URL.createObjectURL(foto.imagem)
    setUrl(novo)
    return () => URL.revokeObjectURL(novo)
  }, [foto])
  return <img src={url} alt="Foto do dia do jogo" className={className} />
}
