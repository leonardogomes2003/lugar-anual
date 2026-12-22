import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import * as bd from '../src/data/bd'
import { definicoesIniciais } from '../src/data/registos'
import { fundir } from '../src/data/sync/fundir'
import type { Foto } from '../src/domain/tipos'
import { jogo } from './ajuda'

const definicoes = (valorLugar = {}) => ({ ...definicoesIniciais(), valorLugar })
const foto = (id: string, jogoId: string): Foto => ({ id, jogoId, imagem: new Blob(['x'], { type: 'image/jpeg' }) })

describe('entrar numa conta com dados no telemóvel', () => {
  it('junta o mesmo jogo sem o duplicar nem perder o que cada lado tem', () => {
    const daConta = jogo({ fui: true, precoBilhete: 3000 })
    const meu = jogo({ fui: false, precoBilhete: 9900 })
    meu.diario.notas = 'Só no telemóvel'
    const f = fundir(
      { jogos: [meu], fotos: [foto('f1', meu.id)], definicoes: definicoes({ '2026/27': 1, '2025/26': 2 }) },
      { jogos: [daConta], fotos: [], definicoes: definicoes({ '2026/27': 3 }) },
    )
    expect(f.jogos).toHaveLength(1)
    expect(f.jogos[0]).toMatchObject({ id: daConta.id, fui: true, precoBilhete: 3000, diario: { notas: 'Só no telemóvel' } })
    expect(f.fotos[0].jogoId).toBe(daConta.id)
    expect(f.definicoes.valorLugar).toEqual({ '2026/27': 3, '2025/26': 2 })
    expect(f.porEnviar.map((p) => p.tipo)).toEqual(['jogo', 'foto', 'definicoes'])
  })

  it('numa conta nova envia tudo; com dados iguais não envia nada', () => {
    const local = { jogos: [jogo(), jogo({ local: 'fora' })], fotos: [], definicoes: definicoes() }
    expect(fundir(local, { jogos: [], fotos: [], definicoes: null }).porEnviar).toHaveLength(3)
    expect(fundir(local, local).porEnviar).toEqual([])
  })
})

describe('pendentes', () => {
  beforeEach(() => bd.limparTudo())

  it('uma alteração feita durante o envio continua por enviar', async () => {
    const j = jogo()
    await bd.guardarJogos([j])
    const enviados = await bd.lerPendentes()
    await new Promise((r) => setTimeout(r, 2))
    await bd.guardarJogos([{ ...j, fui: true }])
    await bd.limparPendentes(enviados)
    expect(await bd.lerPendentes()).toHaveLength(1)
  })

  it('o que vem da conta não tapa uma alteração por enviar', async () => {
    const meu = jogo({ fui: true })
    const outro = jogo()
    await bd.guardarJogos([meu])
    const r = await bd.receber(
      [
        { tipo: 'jogo', id: meu.id, dados: { ...meu, fui: false } },
        { tipo: 'jogo', id: outro.id, dados: outro },
      ],
      7,
    )
    expect(r.jogos.map((j) => j.id)).toEqual([outro.id])
    expect((await bd.lerTudo()).jogos.find((j) => j.id === meu.id)?.fui).toBe(true)
  })

  it('restaurar um backup marca para apagar na conta o que desapareceu', async () => {
    const velho = jogo()
    await bd.guardarJogos([velho])
    await bd.substituirTudo([], [], definicoes())
    expect((await bd.lerPendentes()).map((p) => p.id)).toContain(velho.id)
  })
})
