import type { Financas } from '../../domain/financas'
import { formatarEuros } from '../../domain/formatos'

/**
 * Cada jogo a que fui é um bloco com a largura do preço do bilhete.
 * Azul até pagar o Lugar Anual, dourado daí para a frente.
 */
export function BarraBreakEven({ financas }: { financas: Financas }) {
  const { custoTotal, valorBilhetes, parcelas } = financas
  const escala = Math.max(custoTotal, valorBilhetes)
  const largura = (v: number) => `${(v / escala) * 100}%`
  const pago = valorBilhetes >= custoTotal

  let soma = 0
  const blocos = parcelas.flatMap((p) => {
    const inicio = soma
    soma += p.valor
    const azul = Math.max(0, Math.min(soma, custoTotal) - inicio)
    return [
      { id: `${p.id}-a`, valor: azul, cor: 'bg-azul' },
      { id: `${p.id}-o`, valor: p.valor - azul, cor: 'bg-ouro' },
    ].filter((b) => b.valor > 0)
  })

  return (
    <div>
      <div
        role="progressbar"
        aria-label="Break-even do Lugar Anual"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.floor((valorBilhetes / custoTotal) * 100))}
        aria-valuetext={`${formatarEuros(valorBilhetes)} em bilhetes de ${formatarEuros(custoTotal)}`}
        className="relative flex h-9 overflow-hidden rounded-lg bg-noite"
      >
        {blocos.map((b) => (
          <span key={b.id} className={`${b.cor} border-r-2 border-bancada`} style={{ width: largura(b.valor) }} />
        ))}
        {pago && valorBilhetes > custoTotal && (
          <span className="absolute inset-y-0 w-0.5 bg-white" style={{ left: `calc(${largura(custoTotal)} - 2px)` }} />
        )}
      </div>
      <div className="mt-2 flex justify-between gap-4 text-sm text-nevoa">
        <span>
          <span className="numeros text-base text-branco">{formatarEuros(valorBilhetes)}</span> em bilhetes
        </span>
        <span className="text-right">
          <span className="numeros text-base text-branco">{formatarEuros(custoTotal)}</span> {financas.extras ? 'com extras' : 'pagos'}
        </span>
      </div>
    </div>
  )
}
