import { z } from 'zod'

import { messages } from '@/shared/i18n/messages'
import { oneOf } from './oneOf'
import { CITIZENSHIPS } from '../types'
import {
  JMBG_LENGTH,
  digitsOnly,
  hasForeignJmbgShape,
  hasValidJmbgDate,
  isValidEmail,
  isValidJmbgChecksum,
  isValidPhone,
} from '../validation'

const t = messages.validation

/**
 * Podaci ugovarača — jedini izvor i **tipa** i **pravila**.
 *
 * Šema opisuje oblik i poruke; poslovna pravila (kontrolna cifra JMBG-a,
 * normalizacija telefona, kalendarski datum) ostaju čiste funkcije u
 * `domain/validation.ts` i pozivaju se odavde. Tako se mod-11 ne prepisuje u
 * Zod, testira se bez šeme, a šema ostaje kratka i čitljiva.
 *
 * Ranije su tip (`interface HolderDetails`) i provera (`validateHolder`) bile
 * dve odvojene stvari koje ništa nije primoravalo da se slažu — dodavanje
 * `citizenship` je moglo proći bez pravila i ništa ne bi puklo. Sada ne može.
 *
 * Adresa je **struktuirana** jer polisa traži zapis iz PTT šifarnika, ali se u
 * obrascu ne popunjava po delovima: `street`, `city`, `municipality` i
 * `postalCode` stižu zajedno, izborom jedne stavke. Korisnik kuca samo
 * `houseNumber` — jedino što šifarnik ne zna.
 */
export const holderSchema = z
  .object({
    /**
     * Dvojno državljanstvo podrazumeva i srpsko, pa i tada postoji pravi JMBG —
     * poseban zapis sa šest nula važi samo za `foreign`.
     */
    citizenship: oneOf(CITIZENSHIPS),
    /** ISO kod druge države; prazno kod isključivo srpskog državljanstva. */
    citizenshipCountry: z.string(),
    name: z.string().trim().min(1, t.nameRequired),
    surname: z.string().trim().min(1, t.surnameRequired),
    email: z
      .string()
      .trim()
      .min(1, t.emailRequired)
      .refine(isValidEmail, t.emailInvalid),
    phone: z.string().refine(isValidPhone, t.phoneRequired),
    jmbg: z.string(),
    // Kaskada iz šifarnika — greška može biti samo „nije izabrano".
    city: z.string().min(1, t.cityRequired),
    municipality: z.string().min(1, t.municipalityRequired),
    street: z.string().min(1, t.streetRequired),
    houseNumber: z.string().trim().min(1, t.houseNumberRequired),
    postalCode: z.string(),
  })
  /*
    `superRefine`, a ne `refine` po polju: obe provere zavise od **drugog**
    polja (`citizenship`), pa se moraju raditi nad celim objektom.
  */
  .superRefine((holder, ctx) => {
    if (holder.citizenship !== 'domestic' && !holder.citizenshipCountry) {
      ctx.addIssue({
        code: 'custom',
        path: ['citizenshipCountry'],
        message: t.citizenshipCountryRequired,
      })
    }

    const foreign = holder.citizenship === 'foreign'
    const jmbg = digitsOnly(holder.jmbg)
    const fail = (message: string) => ctx.addIssue({ code: 'custom', path: ['jmbg'], message })

    if (!jmbg) {
      fail(foreign ? t.jmbgRequiredForeign : t.jmbgRequired)
    } else if (jmbg.length !== JMBG_LENGTH) {
      const missing = JMBG_LENGTH - jmbg.length
      fail(missing > 0 ? t.jmbgMissing(missing) : t.jmbgLength)
    } else if (!hasValidJmbgDate(jmbg)) {
      fail(foreign ? t.jmbgDateInvalid : t.jmbgInvalid)
    } else if (foreign) {
      // Strani zapis namerno pada kontrolnu cifru — proverava se oblik.
      if (!hasForeignJmbgShape(jmbg)) fail(t.jmbgForeignSuffix)
    } else if (!isValidJmbgChecksum(jmbg)) {
      fail(t.jmbgInvalid)
    }
  })

export type HolderDetails = z.infer<typeof holderSchema>

export type HolderField = keyof HolderDetails

export type HolderErrors = Partial<Record<HolderField, string>>

/**
 * Greške po polju — oblik koji obrazac već očekuje.
 *
 * Postoji da ekrani koji **ne** koriste React Hook Form (bočni sažetak,
 * `useWizardNavigation`) ne moraju da znaju za Zod. Isti oblik ima i budući
 * odgovor servisa, pa se mapiranje neće menjati.
 */
export function validateHolder(details: HolderDetails): HolderErrors {
  const result = holderSchema.safeParse(details)
  if (result.success) return {}

  const errors: HolderErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0] as HolderField | undefined
    // Prva poruka po polju: druga bi samo prekrila prvu u istom prostoru.
    if (field && !errors[field]) errors[field] = issue.message
  }
  return errors
}

/** „Bulevar oslobođenja 24, 21000 Novi Sad" — za prikaz i za polisu. */
export function formatAddress(
  details: Pick<HolderDetails, 'street' | 'houseNumber' | 'city' | 'postalCode'>,
): string {
  if (!details.street) return ''
  const line = [details.street, details.houseNumber].filter(Boolean).join(' ')
  return [line, [details.postalCode, details.city].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ')
}
