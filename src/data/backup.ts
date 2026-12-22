import type { Definicoes, Foto, Jogo } from '../domain/tipos'
import { escreverFoto, lerDefinicoes, lerFoto } from './registos'
import { eObjeto, lerJogo, texto } from './validar'

const VERSAO = 1

export interface Backup {
  jogos: Jogo[]
  fotos: Foto[]
  definicoes: Definicoes
  exportadoEm: string
}

export async function criarBackup({ jogos, fotos, definicoes, exportadoEm }: Backup): Promise<string> {
  const fotosTexto = await Promise.all(fotos.map(escreverFoto))
  return JSON.stringify({ app: 'lugar-anual', versao: VERSAO, exportadoEm, definicoes, jogos, fotos: fotosTexto })
}

/** Valida tudo antes de a app tocar nos dados que já existem. */
export function lerBackup(conteudo: string): Backup {
  let v: unknown
  try {
    v = JSON.parse(conteudo)
  } catch {
    throw new Error('Este ficheiro não é um JSON válido.')
  }
  if (!eObjeto(v) || v.app !== 'lugar-anual' || !Array.isArray(v.jogos)) {
    throw new Error('Este ficheiro não é um backup desta app.')
  }
  if (v.versao !== VERSAO) throw new Error('Este backup foi feito por outra versão da app.')

  const jogos = v.jogos.map((j, i) => lerJogo(j, i + 1))
  const ids = new Set(jogos.map((j) => j.id))
  const fotos = (Array.isArray(v.fotos) ? v.fotos : []).map((f, i) => {
    const foto = lerFoto(f)
    if (!foto || !ids.has(foto.jogoId)) throw new Error(`Foto n.º ${i + 1}: imagem inválida.`)
    return foto
  })

  return {
    jogos,
    fotos,
    definicoes: { ...lerDefinicoes(v.definicoes), ultimoBackup: texto(v.exportadoEm) || null },
    exportadoEm: texto(v.exportadoEm),
  }
}

/**
 * Abre a folha de partilha do telemóvel quando ela aceita .json; senão, descarrega o ficheiro.
 * Devolve false se a pessoa cancelar.
 */
export async function entregarFicheiro(nome: string, conteudo: string): Promise<boolean> {
  const ficheiro = new File([conteudo], nome, { type: 'application/json' })
  if (navigator.canShare?.({ files: [ficheiro] })) {
    try {
      await navigator.share({ files: [ficheiro] })
      return true
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false
      // Outro erro: segue para a descarga.
    }
  }
  const url = URL.createObjectURL(ficheiro)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}
