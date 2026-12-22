const euros = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' })
const eurosRedondos = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

/** 2550 → "25,50 €"; 2500 → "25 €". */
export const formatarEuros = (centimos: number) => {
  const arredondado = Math.round(centimos)
  return (arredondado % 100 === 0 ? eurosRedondos : euros).format(arredondado / 100)
}

/** Aceita "25", "25,5", "25.50" e "1.250,00". Devolve cêntimos, ou null se não for um valor válido. */
export function lerEuros(texto: string): number | null {
  let limpo = texto.replace(/[€\s]/g, '')
  if (limpo.includes(',')) limpo = limpo.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) limpo = limpo.replace(/\./g, '')
  return /^\d+(\.\d{0,2})?$/.test(limpo) ? Math.round(Number(limpo) * 100) : null
}

/** Meio-dia evita que o fuso horário mude o dia. */
const comoData = (iso: string) => new Date(`${iso}T12:00:00`)

const formatador = (opcoes: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('pt-PT', opcoes)
  return (iso: string) => f.format(comoData(iso))
}

export const diaDoMes = (iso: string) => String(Number(iso.slice(8, 10)))
export const diaDaSemana = (iso: string) => formatador({ weekday: 'short' })(iso).replace('.', '').slice(0, 3)
export const mesEAno = formatador({ month: 'long', year: 'numeric' })
export const mesCurto = (iso: string) => formatador({ month: 'short' })(iso).replace('.', '')
export const dataLonga = formatador({ weekday: 'long', day: 'numeric', month: 'long' })

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
