import { novoJogo, type Jogo } from '../src/domain/tipos'

export const jogo = (mudancas: Partial<Jogo> = {}): Jogo => ({
  ...novoJogo({
    adversario: 'Alverca',
    competicao: 'liga',
    local: 'casa',
    data: '2026-08-09',
    hora: '18:00',
    dataPorConfirmar: false,
    golosPorto: null,
    golosAdversario: null,
    penaltisPorto: null,
    penaltisAdversario: null,
  }),
  ...mudancas,
})
