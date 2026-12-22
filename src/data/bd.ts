import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { epocaDe, hojeIso } from '../domain/epoca'
import type { Definicoes, Foto, Jogo } from '../domain/tipos'

interface Esquema extends DBSchema {
  jogos: { key: string; value: Jogo }
  fotos: { key: string; value: Foto; indexes: { jogoId: string } }
  definicoes: { key: string; value: Definicoes }
}

const CHAVE_DEFINICOES = 'atuais'
let ligacao: Promise<IDBPDatabase<Esquema>> | null = null

function bd() {
  ligacao ??= openDB<Esquema>('lugar-anual', 1, {
    upgrade(db) {
      db.createObjectStore('jogos', { keyPath: 'id' })
      db.createObjectStore('fotos', { keyPath: 'id' }).createIndex('jogoId', 'jogoId')
      db.createObjectStore('definicoes')
    },
  })
  return ligacao
}

export const definicoesIniciais = (): Definicoes => ({
  epocaAtiva: epocaDe(hojeIso()),
  valorLugar: {},
  ultimoBackup: null,
})

export async function lerTudo(): Promise<{ jogos: Jogo[]; definicoes: Definicoes }> {
  const db = await bd()
  const [jogos, definicoes] = await Promise.all([db.getAll('jogos'), db.get('definicoes', CHAVE_DEFINICOES)])
  return { jogos, definicoes: definicoes ?? definicoesIniciais() }
}

export async function guardarJogos(jogos: Jogo[]) {
  const tx = (await bd()).transaction('jogos', 'readwrite')
  await Promise.all([...jogos.map((j) => tx.store.put(j)), tx.done])
}

export async function guardarDefinicoes(definicoes: Definicoes) {
  await (await bd()).put('definicoes', definicoes, CHAVE_DEFINICOES)
}

/** Apaga o jogo e as fotos dele. */
export async function apagarJogo(id: string) {
  const tx = (await bd()).transaction(['jogos', 'fotos'], 'readwrite')
  const fotos = await tx.objectStore('fotos').index('jogoId').getAllKeys(id)
  await Promise.all([
    tx.objectStore('jogos').delete(id),
    ...fotos.map((f) => tx.objectStore('fotos').delete(f)),
    tx.done,
  ])
}

export const lerFotos = async (jogoId: string) => (await bd()).getAllFromIndex('fotos', 'jogoId', jogoId)
export const lerTodasAsFotos = async () => (await bd()).getAll('fotos')
export const guardarFoto = async (foto: Foto) => void (await (await bd()).put('fotos', foto))
export const apagarFoto = async (id: string) => (await bd()).delete('fotos', id)

/** Substitui tudo numa só transação: se algo falhar, os dados antigos ficam como estavam. */
export async function substituirTudo(jogos: Jogo[], fotos: Foto[], definicoes: Definicoes) {
  const tx = (await bd()).transaction(['jogos', 'fotos', 'definicoes'], 'readwrite')
  const [sj, sf, sd] = [tx.objectStore('jogos'), tx.objectStore('fotos'), tx.objectStore('definicoes')]
  await Promise.all([
    sj.clear(),
    sf.clear(),
    ...jogos.map((j) => sj.put(j)),
    ...fotos.map((f) => sf.put(f)),
    sd.put(definicoes, CHAVE_DEFINICOES),
    tx.done,
  ])
}
