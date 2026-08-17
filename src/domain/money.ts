/**
 * Novac se modeluje kao **ceo broj dinara**, ne kao decimalni broj.
 *
 * Zašto dinar a ne para: dinar je jedina jedinica koja se korisniku ikada
 * prikazuje. Da računamo u parama a prikazujemo dinare, vratili bismo grešku
 * koju prototip ima — stavke razrade zaokružene nezavisno se ne saberu u
 * prikazani ukupan iznos. Ovako je prikazano == obračunato, po definiciji.
 *
 * Ako zatreba preciznost na paru, menja se samo ova datoteka.
 */

declare const brand: unique symbol
/** Ceo broj dinara. */
export type Money = number & { readonly [brand]?: 'RSD' }

export const ZERO = 0 as Money

export function money(value: number): Money {
  return Math.round(value) as Money
}

export function add(...values: readonly Money[]): Money {
  return values.reduce<number>((sum, v) => sum + v, 0) as Money
}

export function subtract(a: Money, b: Money): Money {
  return (a - b) as Money
}

/** Procenat iznosa, zaokružen na dinar. */
export function percentOf(value: Money, percent: number): Money {
  return money(value * percent)
}

/**
 * Raspoređuje `total` na učesnike srazmerno težinama, tako da zbir delova
 * bude **tačno** `total` (metod najvećeg ostatka).
 *
 * Koristi se da cena po putniku, sabrana, uvek da prikazani ukupan iznos.
 */
export function allocate(total: Money, weights: readonly number[]): Money[] {
  const sum = weights.reduce((a, w) => a + w, 0)
  if (weights.length === 0) return []
  if (sum <= 0) {
    // Bez težina — ravnomerno, ostatak prvima.
    const base = Math.floor(total / weights.length)
    const parts = weights.map(() => base as Money)
    let rest = total - base * weights.length
    for (let i = 0; rest > 0; i++, rest--) parts[i] = ((parts[i] ?? 0) + 1) as Money
    return parts
  }

  const exact = weights.map((w) => (total * w) / sum)
  const floors = exact.map((v) => Math.floor(v))
  let remainder = total - floors.reduce((a, v) => a + v, 0)

  const order = exact
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac)

  const parts = floors.slice()
  for (const { i } of order) {
    if (remainder <= 0) break
    parts[i] = (parts[i] ?? 0) + 1
    remainder--
  }
  return parts as Money[]
}

const formatter = new Intl.NumberFormat('sr-RS', {
  maximumFractionDigits: 0,
  useGrouping: true,
})

/** „2.793" — grupisano tačkom, bez oznake valute. */
export function formatAmount(value: Money): string {
  return formatter.format(value)
}

/** „2.793 RSD" */
export function formatRsd(value: Money): string {
  return `${formatAmount(value)} RSD`
}
