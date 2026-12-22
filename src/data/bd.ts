import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb'
import type { Definicoes, Foto, Jogo } from '../domain/tipos'
import { definicoesIniciais, lerDefinicoes, lerFoto } from './registos'
import type { Registo, TipoRegisto } from './sync/api'
import { lerJogo } from './validar'

/** Algo que mudou neste telemóvel e ainda não chegou à conta. */
export interface Pendente {
  tipo: TipoRegisto
  id: string
  alterado: number
}

export interface Conta {
  username: string
  /** null quando a sessão terminou e é preciso entrar outra vez. */
  token: string | null
  /** Até onde este telemóvel já recebeu. */
  versao: number
}

interface Esquema extends DBSchema {
  jogos: { key: string; value: Jogo }
  fotos: { key: string; value: Foto; indexes: { jogoId: string } }
  definicoes: { key: string; value: Definicoes }
  pendentes: { key: [string, string]; value: Pendente }
  conta: { key: string; value: Conta }
}

const UNICA = 'atuais'
const TODAS = ['jogos', 'fotos', 'definicoes', 'pendentes', 'conta'] as const
let ligacao: Promise<IDBPDatabase<Esquema>> | null = null

function bd() {
  ligacao ??= openDB<Esquema>('lugar-anual', 2, {
    upgrade(db, versaoAntiga) {
      if (versaoAntiga < 1) {
        db.createObjectStore('jogos', { keyPath: 'id' })
        db.createObjectStore('fotos', { keyPath: 'id' }).createIndex('jogoId', 'jogoId')
        db.createObjectStore('definicoes')
      }
      if (versaoAntiga < 2) {
        db.createObjectStore('pendentes', { keyPath: ['tipo', 'id'] })
        db.createObjectStore('conta')
      }
    },
    blocking(_atual, _nova, evento) {
      ;(evento.target as IDBDatabase).close()
      ligacao = null
    },
  })
  return ligacao
}

type Escrita = IDBPTransaction<Esquema, (typeof TODAS)[number][], 'readwrite'>

const escrever = async (): Promise<Escrita> => (await bd()).transaction([...TODAS], 'readwrite')

const marcar = (tx: Escrita, tipo: TipoRegisto, id: string) =>
  tx.objectStore('pendentes').put({ tipo, id, alterado: Date.now() })

export async function lerTudo(): Promise<{ jogos: Jogo[]; definicoes: Definicoes; conta: Conta | null }> {
  const db = await bd()
  const [jogos, definicoes, conta] = await Promise.all([
    db.getAll('jogos'),
    db.get('definicoes', UNICA),
    db.get('conta', UNICA),
  ])
  return { jogos, definicoes: definicoes ?? definicoesIniciais(), conta: conta ?? null }
}

export async function guardarJogos(jogos: Jogo[]) {
  const tx = await escrever()
  await Promise.all([...jogos.flatMap((j) => [tx.objectStore('jogos').put(j), marcar(tx, 'jogo', j.id)]), tx.done])
}

export async function guardarDefinicoes(definicoes: Definicoes) {
  const tx = await escrever()
  await Promise.all([tx.objectStore('definicoes').put(definicoes, UNICA), marcar(tx, 'definicoes', UNICA), tx.done])
}

/** Apaga o jogo e as fotos dele. */
export async function apagarJogo(id: string) {
  const tx = await escrever()
  const fotos = await tx.objectStore('fotos').index('jogoId').getAllKeys(id)
  await Promise.all([
    tx.objectStore('jogos').delete(id),
    marcar(tx, 'jogo', id),
    ...fotos.flatMap((f) => [tx.objectStore('fotos').delete(f), marcar(tx, 'foto', f)]),
    tx.done,
  ])
}

export const lerFotos = async (jogoId: string) => (await bd()).getAllFromIndex('fotos', 'jogoId', jogoId)
export const lerTodasAsFotos = async () => (await bd()).getAll('fotos')

export async function guardarFoto(foto: Foto) {
  const tx = await escrever()
  await Promise.all([tx.objectStore('fotos').put(foto), marcar(tx, 'foto', foto.id), tx.done])
}

export async function apagarFoto(id: string) {
  const tx = await escrever()
  await Promise.all([tx.objectStore('fotos').delete(id), marcar(tx, 'foto', id), tx.done])
}

/** Substitui tudo numa só transação: se algo falhar, os dados antigos ficam como estavam. */
export async function substituirTudo(jogos: Jogo[], fotos: Foto[], definicoes: Definicoes) {
  const tx = await escrever()
  const [sj, sf, sd] = [tx.objectStore('jogos'), tx.objectStore('fotos'), tx.objectStore('definicoes')]
  const [jogosAntigos, fotosAntigas] = await Promise.all([sj.getAllKeys(), sf.getAllKeys()])
  await Promise.all([
    sj.clear(),
    sf.clear(),
    ...jogos.map((j) => sj.put(j)),
    ...fotos.map((f) => sf.put(f)),
    sd.put(definicoes, UNICA),
    // Os que desaparecem também ficam pendentes, para serem apagados na conta.
    ...[...jogosAntigos, ...jogos.map((j) => j.id)].map((id) => marcar(tx, 'jogo', id)),
    ...[...fotosAntigas, ...fotos.map((f) => f.id)].map((id) => marcar(tx, 'foto', id)),
    marcar(tx, 'definicoes', UNICA),
    tx.done,
  ])
}

// --- Conta e sincronização ---

export const lerConta = async () => (await (await bd()).get('conta', UNICA)) ?? null
export const guardarConta = async (conta: Conta) => void (await (await bd()).put('conta', conta, UNICA))

/** Esvazia o telemóvel ao sair da conta: os dados ficam no servidor. */
export async function limparTudo() {
  const tx = await escrever()
  await Promise.all([...TODAS.map((s) => tx.objectStore(s).clear()), tx.done])
}

export const lerPendentes = async () => (await bd()).getAll('pendentes')

/** Lê o que está guardado para um pendente. undefined quer dizer que foi apagado. */
export async function lerRegisto({ tipo, id }: Pendente): Promise<Jogo | Foto | Definicoes | undefined> {
  const db = await bd()
  if (tipo === 'jogo') return db.get('jogos', id)
  if (tipo === 'foto') return db.get('fotos', id)
  return db.get('definicoes', UNICA)
}

/** Já chegaram ao servidor. Se entretanto houve outra alteração, essa continua pendente. */
export async function limparPendentes(enviados: Pendente[]) {
  const tx = await escrever()
  const s = tx.objectStore('pendentes')
  await Promise.all(
    enviados.map(async (p) => {
      const atual = await s.get([p.tipo, p.id])
      if (atual?.alterado === p.alterado) await s.delete([p.tipo, p.id])
    }),
  )
  await tx.done
}

export interface Recebidos {
  jogos: Jogo[]
  jogosApagados: string[]
  definicoes: Omit<Definicoes, 'ultimoBackup'> | null
}

/**
 * Grava o que veio da conta e avança a versão, tudo junto. O que tem alterações por enviar
 * não é tocado: o servidor decide qual é a mais recente no envio seguinte.
 */
export async function receber(registos: Registo[], versao: number): Promise<Recebidos> {
  const jogos: Jogo[] = []
  const fotos: Foto[] = []
  const apagados: Registo[] = []
  let definicoes: Recebidos['definicoes'] = null
  for (const r of registos) {
    if (r.tipo === 'definicoes') definicoes = r.dados ? lerDefinicoes(r.dados) : null
    else if (r.dados === null) apagados.push(r)
    else if (r.tipo === 'jogo') jogos.push(lerJogo(r.dados, jogos.length + 1))
    else if (r.tipo === 'foto') {
      const foto = lerFoto(r.dados)
      if (foto) fotos.push(foto)
    }
  }

  const tx = await escrever()
  const [sj, sf, sd, sc] = [tx.objectStore('jogos'), tx.objectStore('fotos'), tx.objectStore('definicoes'), tx.objectStore('conta')]
  const pendentes = new Set((await tx.objectStore('pendentes').getAllKeys()).map(String))
  const livre = (tipo: TipoRegisto, id: string) => !pendentes.has(String([tipo, id]))
  const aplicados: Recebidos = {
    jogos: jogos.filter((j) => livre('jogo', j.id)),
    jogosApagados: apagados.filter((r) => r.tipo === 'jogo' && livre('jogo', r.id)).map((r) => r.id),
    definicoes: livre('definicoes', UNICA) ? definicoes : null,
  }
  const [conta, atuais] = await Promise.all([sc.get(UNICA), sd.get(UNICA)])
  await Promise.all([
    ...aplicados.jogos.map((j) => sj.put(j)),
    ...aplicados.jogosApagados.map((id) => sj.delete(id)),
    ...fotos.filter((f) => livre('foto', f.id)).map((f) => sf.put(f)),
    ...apagados.filter((r) => r.tipo === 'foto' && livre('foto', r.id)).map((r) => sf.delete(r.id)),
    aplicados.definicoes && sd.put({ ultimoBackup: atuais?.ultimoBackup ?? null, ...aplicados.definicoes }, UNICA),
    conta && sc.put({ ...conta, versao }, UNICA),
    tx.done,
  ])
  return aplicados
}

export interface Fusao {
  jogos: Jogo[]
  fotos: Foto[]
  definicoes: Definicoes
  /** O que a conta ainda não tem. */
  porEnviar: { tipo: TipoRegisto; id: string }[]
}

/** Troca os dados do telemóvel pelos já juntos com a conta. */
export async function gravarFusao({ jogos, fotos, definicoes, porEnviar }: Fusao, conta: Conta) {
  const tx = await escrever()
  await Promise.all([
    ...TODAS.map((s) => tx.objectStore(s).clear()),
    ...jogos.map((j) => tx.objectStore('jogos').put(j)),
    ...fotos.map((f) => tx.objectStore('fotos').put(f)),
    tx.objectStore('definicoes').put(definicoes, UNICA),
    tx.objectStore('conta').put(conta, UNICA),
    ...porEnviar.map((p) => marcar(tx, p.tipo, p.id)),
    tx.done,
  ])
}
