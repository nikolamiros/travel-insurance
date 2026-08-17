import { z } from 'zod'

import { messages } from '@/shared/i18n/messages'
import { cvvLength, detectBrand, isLuhnValid } from '../card'
import { digitsOnly } from '../validation'

const t = messages.validation

const MIN_CARD_DIGITS = 13
const MIN_HOLDER_NAME = 3
const EXPIRY_RE = /^(\d{2})\/(\d{2})$/

/**
 * Podaci platne kartice — jedini izvor i tipa i pravila.
 *
 * ⚠️ Ovaj oblik postoji samo dok radi `MockPaymentProvider`. **Pravi procesor
 * ove podatke ne sme da dobije ovim putem** — PCI-DSS traži hosted fields
 * procesora ili preusmerenje na banku. Vidi upozorenje u `PaymentProvider.ts`.
 *
 * `now` je argument, a ne `new Date()` u telu: bez toga se test „kartica važi do
 * poslednjeg dana meseca isteka" ne može napisati bez lažiranja sata.
 */
export function cardSchema(now: Date = new Date()) {
  return z
    .object({
      number: z.string(),
      expiry: z.string(),
      cvv: z.string(),
      holderName: z.string().trim().min(MIN_HOLDER_NAME, t.cardHolder),
    })
    /*
      `superRefine` jer dve provere zavise od drugog polja: dužina CVV-a se
      izvodi iz broja kartice (Amex traži četiri cifre), a rok isteka poredi dva
      dela istog zapisa.
    */
    .superRefine((card, ctx) => {
      const fail = (field: 'number' | 'expiry' | 'cvv', message: string) =>
        ctx.addIssue({ code: 'custom', path: [field], message })

      const digits = digitsOnly(card.number)
      if (digits.length < MIN_CARD_DIGITS) fail('number', t.cardNumberIncomplete)
      else if (!isLuhnValid(digits)) fail('number', t.cardNumberInvalid)

      const match = EXPIRY_RE.exec(card.expiry)
      if (!match) {
        fail('expiry', t.cardExpiryFormat)
      } else {
        const month = Number(match[1])
        const year = 2000 + Number(match[2])
        if (month < 1 || month > 12) {
          fail('expiry', t.cardExpiryMonth)
        } else if (new Date(year, month, 1) <= now) {
          // Kartica važi do poslednjeg dana navedenog meseca.
          fail('expiry', t.cardExpired)
        }
      }

      const required = cvvLength(detectBrand(card.number))
      if (digitsOnly(card.cvv).length < required) fail('cvv', t.cardCvv(required))
    })
}

export type CardDetails = z.infer<ReturnType<typeof cardSchema>>

export type CardField = keyof CardDetails

export type CardErrors = Partial<Record<CardField, string>>

/** Greške po polju — za pozivaoce koji ne koriste React Hook Form. */
export function validateCard(card: CardDetails, now?: Date): CardErrors {
  const result = cardSchema(now).safeParse(card)
  if (result.success) return {}

  const errors: CardErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0] as CardField | undefined
    if (field && !errors[field]) errors[field] = issue.message
  }
  return errors
}
