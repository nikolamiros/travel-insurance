/**
 * Validacija i formatiranje kartice — samo za demonstracioni tok plaćanja.
 *
 * UPOZORENJE: u produkciji broj kartice, CVV i datum isteka ne smeju da prođu
 * kroz stanje aplikacije. PCI-DSS traži hosted fields procesora (iframe) ili
 * preusmerenje na banku. Ova datoteka postoji da bi demo tok radio i da bi
 * granica bila očigledna — vidi `payment/PaymentProvider.ts`.
 */

import { digitsOnly } from './validation'

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'dina' | null

export function detectBrand(cardNumber: string): CardBrand {
  const d = digitsOnly(cardNumber)
  if (d.startsWith('4')) return 'visa'
  if (/^5[1-5]/.test(d)) return 'mastercard'
  if (/^3[47]/.test(d)) return 'amex'
  if (/^(9891|655)/.test(d)) return 'dina'
  return null
}

export const BRAND_LABELS: Record<NonNullable<CardBrand>, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'Amex',
  dina: 'Dina',
}

/** Luhn kontrolna suma. */
export function isLuhnValid(cardNumber: string): boolean {
  const d = digitsOnly(cardNumber)
  if (d.length < 13) return false

  let sum = 0
  let double = false
  for (let i = d.length - 1; i >= 0; i--) {
    let digit = Number(d[i])
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

/** „4111111111111111" → „4111 1111 1111 1111" (Amex: 4-6-5). */
export function formatCardNumber(value: string): string {
  const d = digitsOnly(value).slice(0, 19)
  if (detectBrand(d) === 'amex') {
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ')
  }
  return d.replace(/(.{4})/g, '$1 ').trim()
}

/** „1228" → „12/28" */
export function formatExpiry(value: string): string {
  const d = digitsOnly(value).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

export function cvvLength(brand: CardBrand): number {
  return brand === 'amex' ? 4 : 3
}
