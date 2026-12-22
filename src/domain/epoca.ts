/** A época vai de julho a junho: 2026-08-09 pertence a "2026/27". */
export function epocaDe(data: string): string {
  const ano = Number(data.slice(0, 4))
  const mes = Number(data.slice(5, 7))
  return nomeEpoca(mes >= 7 ? ano : ano - 1)
}

export function nomeEpoca(anoInicio: number): string {
  return `${anoInicio}/${String((anoInicio + 1) % 100).padStart(2, '0')}`
}

export function epocaVizinha(epoca: string, passo: number): string {
  return nomeEpoca(Number(epoca.slice(0, 4)) + passo)
}

/** Data de hoje em AAAA-MM-DD, na hora do telemóvel. */
export function hojeIso(agora = new Date()): string {
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`
}
