import { definicoesIniciais } from './bd'
import type { Definicoes, Foto, Jogo } from '../domain/tipos'
import { eObjeto, epocaValida, inteiro, lerJogo, texto } from './validar'

const VERSAO = 1

export interface Backup {
  jogos: Jogo[]
  fotos: Foto[]
  definicoes: Definicoes
  exportadoEm: string
}

export async function criarBackup({ jogos, fotos, definicoes, exportadoEm }: Backup): Promise<string> {
  const fotosTexto = await Promise.all(
    fotos.map(async (f) => ({ id: f.id, jogoId: f.jogoId, tipo: f.imagem.type, base64: await paraBase64(f.imagem) })),
  )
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
  const fotos = (Array.isArray(v.fotos) ? v.fotos : []).map((f, i): Foto => {
    if (!eObjeto(f) || !texto(f.id) || !ids.has(texto(f.jogoId)) || !/^image\/(jpeg|png|webp)$/.test(texto(f.tipo))) {
      throw new Error(`Foto n.º ${i + 1}: formato inválido.`)
    }
    try {
      return { id: texto(f.id), jogoId: texto(f.jogoId), imagem: deBase64(texto(f.base64), texto(f.tipo)) }
    } catch {
      throw new Error(`Foto n.º ${i + 1}: imagem danificada.`)
    }
  })

  const d = eObjeto(v.definicoes) ? v.definicoes : {}
  const valores = Object.entries(eObjeto(d.valorLugar) ? d.valorLugar : {}).filter(
    ([epoca, valor]) => epocaValida(epoca) && inteiro(valor) !== null,
  )
  return {
    jogos,
    fotos,
    definicoes: {
      epocaAtiva: epocaValida(d.epocaAtiva) ? d.epocaAtiva : definicoesIniciais().epocaAtiva,
      valorLugar: Object.fromEntries(valores) as Record<string, number>,
      ultimoBackup: texto(v.exportadoEm) || null,
    },
    exportadoEm: texto(v.exportadoEm),
  }
}

async function paraBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binario = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binario)
}

function deBase64(base64: string, tipo: string): Blob {
  return new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: tipo })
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
