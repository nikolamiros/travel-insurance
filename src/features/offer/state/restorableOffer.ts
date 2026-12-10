import { z } from 'zod'

import {
  AGE_BANDS,
  PACKAGE_TYPES,
  PAYMENT_METHODS,
  PLANS,
  TRAVELER_ROLES,
  TRIP_PURPOSES,
  TRIP_TYPES,
  ZONES,
} from '@/domain/types'
import { oneOf } from '@/domain/schemas/oneOf'
import { COUNTRY_CODES, countryByCode } from '@/domain/countries'
import { LAST_STEP_INDEX } from './steps'

/**
 * Oblik nedovršene ponude koja se čuva na uređaju.
 *
 * Šema stoji **uz `persistence.ts`, a ne u `domain/`**, jer ovo nije poslovno
 * pravilo nego zapis stanja čarobnjaka: `stepIndex` i `customDays` su podaci o
 * ekranu, ne o osiguranju. `domain/` ostaje ono što bi preživelo prepisivanje
 * celog UI-ja.
 *
 * ⚠️ Ovde **nema nijednog ličnog podatka.** Ime, e-mail, telefon, adresa i JMBG
 * se ne upisuju nigde — prototip ih je čuvao u čistom tekstu, što je pravni
 * rizik, a ne samo tehnički propust. Ako dodaješ polje, prvo proveri spada li u
 * ponudu ili u ugovarača.
 */
export const restorableOfferSchema = z.object({
  stepIndex: z.number().int().min(0).max(LAST_STEP_INDEX),
  // `null` je ispravno: ponuda je sačuvana pre nego što je datum izabran.
  startDate: z.iso.date().nullable(),
  days: z.union([z.number(), z.literal('')]),
  customDays: z.boolean(),
  tripType: oneOf(TRIP_TYPES),
  destination: oneOf(COUNTRY_CODES).nullable(),
  zone: oneOf(ZONES).nullable(),
  packageType: oneOf(PACKAGE_TYPES),
  travelers: z
    .array(
      z.object({
        id: z.string(),
        age: oneOf(AGE_BANDS),
        role: oneOf(TRAVELER_ROLES),
      }),
    )
    .min(1)
    // `readonly` da izvedeni tip odgovara `WizardState`, koji je ceo nepromenljiv.
    .readonly(),
  tripPurpose: oneOf(TRIP_PURPOSES).nullable(),
  promoCode: z.string(),
  plan: oneOf(PLANS).nullable(),
  cancellationCover: z.boolean(),
  cancellationAgency: z.string(),
  cancellationContract: z.string(),
  tripPrice: z.union([z.number(), z.literal('')]),
  paymentMethod: oneOf(PAYMENT_METHODS),
})
  /*
    Zemlja i zona moraju da se slažu. Inače bi se tarifirala zona koju zemlja
    ne određuje — izmenjen zapis se odbacuje kao i svaki drugi pokvaren.
  */
  .refine(
    (offer) => offer.destination === null || countryByCode(offer.destination)?.zone === offer.zone,
    { path: ['zone'] },
  )
  .readonly()

/**
 * Tip se **izvodi iz šeme**, ne piše zasebno.
 *
 * Zato `toRestorableOffer()` prestaje da se kompajlira čim se u `WizardState`
 * doda polje kog u šemi nema — greška stiže pri prevođenju, a ne kao tiho
 * odbijena sačuvana ponuda kod korisnika.
 */
export type RestorableOffer = z.infer<typeof restorableOfferSchema>
