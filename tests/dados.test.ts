import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import calendario from '../public/dados/epoca-2026-27.json'
import { criarBackup, lerBackup } from '../src/data/backup'
import { apagarJogo, guardarFoto, guardarJogos, lerFotos, lerTodasAsFotos, lerTudo, substituirTudo } from '../src/data/bd'
import { lerJogosDeJson } from '../src/data/sources/formatos'
import { juntarJogos } from '../src/data/sources/juntar'
import { jogo } from './ajuda'

const openfootball = (date: string, team1: string, team2: string, extra = {}) => ({ round: 'x', date, team1, team2, ...extra })

describe('importar jogos', () => {
  it('lê o calendário incluído e não o duplica à segunda vez', () => {
    const importados = lerJogosDeJson(calendario)
    const primeira = juntarJogos([], importados)
    expect(primeira.novos).toBe(48)
    expect(juntarJogos(primeira.alterados, importados)).toEqual({ alterados: [], novos: 0, atualizados: 0 })
  })

  it('lê openfootball e troca os golos nos jogos fora', () => {
    const [j] = lerJogosDeJson({
      matches: [
        openfootball('2026-09-12', 'Casa Pia AC', 'FC Porto', { time: '18:00', score: { ft: [1, 4] } }),
        openfootball('2026-09-12', 'CS Marítimo', 'CD Nacional'),
      ],
    })
    expect(j).toMatchObject({ adversario: 'Casa Pia', local: 'fora', golosPorto: 4, golosAdversario: 1 })
  })

  it('uma fonte atrasada não apaga resultados nem datas confirmadas', () => {
    const base = juntarJogos([], lerJogosDeJson(calendario)).alterados
    const atrasada = lerJogosDeJson({
      matches: [
        openfootball('2026-12-06', 'CD Santa Clara', 'FC Porto'),
        openfootball('2026-12-27', 'FC Porto', 'CD Nacional'),
        openfootball('2026-10-31', 'FC Porto', 'GD Estoril Praia', { time: '20:30' }),
        openfootball('2027-04-04', 'FC Porto', 'Vitória Guimarães'),
        openfootball('2027-05-16', 'FC Porto', 'Sporting Clube de Braga'),
      ],
    })
    expect(juntarJogos(base, atrasada)).toEqual({ alterados: [], novos: 0, atualizados: 0 })
  })

  it('atualiza o resultado sem mexer na presença nem no diário', () => {
    const meu = jogo({ fui: true, precoBilhete: 3000 })
    meu.diario.notas = 'Grande noite'
    const { alterados, atualizados } = juntarJogos([meu], [{ ...meu, golosPorto: 2, golosAdversario: 0 }])
    expect(atualizados).toBe(1)
    expect(alterados[0]).toMatchObject({ id: meu.id, golosPorto: 2, fui: true, precoBilhete: 3000, diario: { notas: 'Grande noite' } })
  })

  it('explica o erro em português', () => {
    expect(() => lerJogosDeJson([{ adversario: 'Braga', data: '2026-02-30' }])).toThrow('Jogo n.º 1: a data')
    expect(() => lerJogosDeJson({ x: 1 })).toThrow('lista de jogos')
  })
})

describe('backup', () => {
  it('recupera jogos, definições e fotos byte a byte', async () => {
    const meu = jogo({ fui: true, precoBilhete: 3050 })
    const bytes = Uint8Array.from({ length: 70_000 }, (_, i) => i % 256)
    const definicoes = { epocaAtiva: '2026/27', valorLugar: { '2026/27': 25000 }, ultimoBackup: null }
    const texto = await criarBackup({
      jogos: [meu],
      fotos: [{ id: 'f1', jogoId: meu.id, imagem: new Blob([bytes], { type: 'image/jpeg' }) }],
      definicoes,
      exportadoEm: '2026-12-22T10:00:00.000Z',
    })
    const lido = lerBackup(texto)
    await substituirTudo(lido.jogos, lido.fotos, lido.definicoes)
    const guardado = await lerTudo()
    expect(guardado.jogos).toEqual([meu])
    expect(guardado.definicoes.valorLugar).toEqual(definicoes.valorLugar)
    const [foto] = await lerFotos(meu.id)
    expect(new Uint8Array(await foto.imagem.arrayBuffer())).toEqual(bytes)
  })

  it('recusa ficheiros que não são backups', () => {
    expect(() => lerBackup('olá')).toThrow('JSON válido')
    expect(() => lerBackup('{"jogos":[]}')).toThrow('não é um backup')
    expect(() => lerBackup('{"app":"lugar-anual","versao":9,"jogos":[]}')).toThrow('outra versão')
  })

  it('apagar um jogo apaga também as fotos', async () => {
    const j = jogo()
    await guardarJogos([j])
    await guardarFoto({ id: 'f2', jogoId: j.id, imagem: new Blob(['x'], { type: 'image/jpeg' }) })
    await apagarJogo(j.id)
    expect((await lerTodasAsFotos()).some((f) => f.jogoId === j.id)).toBe(false)
  })
})
