import { epocaDe } from '../../domain/epoca'
import { temResultado } from '../../domain/jogo'
import { novoJogo, type DadosJogo, type Jogo } from '../../domain/tipos'

export interface Juncao {
  /** Só os jogos novos ou alterados, prontos a gravar. */
  alterados: Jogo[]
  novos: number
  atualizados: number
}

/**
 * Junta jogos importados aos que já existem. Nunca mexe na presença, nos preços nem no
 * diário, e uma fonte com menos informação não apaga o que já se sabe.
 */
export function juntarJogos(existentes: Jogo[], importados: DadosJogo[]): Juncao {
  const atuais = new Map(existentes.map((j) => [j.id, j]))
  const usados = new Set<string>()
  const alterados = new Map<string, Jogo>()
  let novos = 0
  let atualizados = 0

  for (const dados of importados) {
    const par = encontrarJogo([...atuais.values()].filter((j) => !usados.has(j.id)), dados)
    if (!par) {
      const jogo = novoJogo(dados)
      usados.add(jogo.id)
      alterados.set(jogo.id, jogo)
      novos++
      continue
    }
    usados.add(par.id)
    const junto = combinar(par, dados)
    if (JSON.stringify(junto) !== JSON.stringify(par)) {
      alterados.set(junto.id, junto)
      atualizados++
    }
  }
  return { alterados: [...alterados.values()], novos, atualizados }
}

export function encontrarJogo(jogos: Jogo[], d: DadosJogo): Jogo | undefined {
  const distancia = (j: Jogo) => Math.abs(Date.parse(j.data) - Date.parse(d.data)) / 86_400_000
  return jogos
    .filter(
      (j) =>
        j.competicao === d.competicao &&
        j.local === d.local &&
        epocaDe(j.data) === epocaDe(d.data) &&
        chave(j.adversario) === chave(d.adversario) &&
        // Na Liga só há um jogo em casa e outro fora com cada equipa, por isso um adiamento
        // continua a ser o mesmo jogo. Nas outras provas o adversário pode repetir-se.
        (d.competicao === 'liga' || distancia(j) <= 21),
    )
    .sort((a, b) => distancia(a) - distancia(b))[0]
}

function combinar(atual: Jogo, d: DadosJogo): Jogo {
  const junto = { ...atual }
  if (temResultado(d)) {
    junto.golosPorto = d.golosPorto
    junto.golosAdversario = d.golosAdversario
    // Se o empate se mantém e a fonte não traz penáltis, ficam os que já lá estavam.
    const mantemPenaltis = d.penaltisPorto === null && d.golosPorto === d.golosAdversario
    junto.penaltisPorto = mantemPenaltis ? atual.penaltisPorto : d.penaltisPorto
    junto.penaltisAdversario = mantemPenaltis ? atual.penaltisAdversario : d.penaltisAdversario
  }
  const fonteSabeMais = !d.dataPorConfirmar && (temResultado(d) || !temResultado(atual))
  if (fonteSabeMais || (atual.dataPorConfirmar && d.dataPorConfirmar)) {
    junto.hora = d.hora ?? (d.data === atual.data ? atual.hora : null)
    junto.data = d.data
    junto.dataPorConfirmar = d.dataPorConfirmar
  }
  return junto
}

const chave = (nome: string) =>
  nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
