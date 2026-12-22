// Como as fotos e as definições se escrevem em JSON, tanto no backup como na sincronização.
import { epocaDe, hojeIso } from '../domain/epoca'
import type { Definicoes, Foto } from '../domain/tipos'
import { deBase64, paraBase64 } from './base64'
import { eObjeto, epocaValida, inteiro, texto } from './validar'

export const definicoesIniciais = (): Definicoes => ({
  epocaAtiva: epocaDe(hojeIso()),
  valorLugar: {},
  ultimoBackup: null,
})

export const escreverFoto = async (f: Foto) => ({
  id: f.id,
  jogoId: f.jogoId,
  tipo: f.imagem.type,
  base64: await paraBase64(f.imagem),
})

/** null se não for uma foto válida. */
export function lerFoto(v: unknown): Foto | null {
  if (!eObjeto(v) || !texto(v.id) || !texto(v.jogoId) || !/^image\/(jpeg|png|webp)$/.test(texto(v.tipo))) return null
  try {
    return { id: texto(v.id), jogoId: texto(v.jogoId), imagem: deBase64(texto(v.base64), texto(v.tipo)) }
  } catch {
    return null
  }
}

/** Sem a data do último backup, que é de cada telemóvel. */
export function lerDefinicoes(v: unknown): Omit<Definicoes, 'ultimoBackup'> {
  const d = eObjeto(v) ? v : {}
  const valores = Object.entries(eObjeto(d.valorLugar) ? d.valorLugar : {}).filter(
    ([epoca, valor]) => epocaValida(epoca) && inteiro(valor) !== null,
  )
  return {
    epocaAtiva: epocaValida(d.epocaAtiva) ? d.epocaAtiva : definicoesIniciais().epocaAtiva,
    valorLugar: Object.fromEntries(valores) as Record<string, number>,
  }
}
