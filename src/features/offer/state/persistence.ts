import { LAST_STEP_INDEX } from './steps'
import { restorableOfferSchema, type RestorableOffer } from './restorableOffer'

/**
 * Trajno čuvanje nedovršene ponude.
 *
 * Namerno se čuva **samo ponuda** — datum, zona, putnici, nivo pokrića.
 * Ime, e-mail, telefon, adresa i JMBG se ne upisuju nigde. Prototip ih je
 * čuvao u `localStorage` u čistom tekstu; JMBG je poseban lični podatak i
 * takvo čuvanje je pravni rizik, a ne samo tehnički propust.
 */

const STORAGE_KEY = 'putno-osiguranje/ponuda'
/**
 * Podiže se svaki put kad se `RestorableOffer` promeni — stariji zapis se tada
 * odbacuje umesto da se pokušava spasiti.
 *
 * v3: dodati `packageType`, `tripPurpose`, `promoCode`
 * v4: `tripType` više nije `'single' | 'year'` nego `'single' | 'multi'`
 * v5: uklonjen paket `group`; starosne grupe usklađene sa generali.rs
 * v6: putnik ima `role` (odrasli/dete); proširen spisak svrha putovanja
 * v7: podaci o aranžmanu uz otkaz putovanja (agencija, ugovor, cena)
 * v8: `plan` sme da bude `null` — „nije izabrano" se razlikuje od „Standard"
 * v9: isto i za `startDate`, `zone` i `tripPurpose`
 * v10: `destination` — zemlja putovanja; zona se izvodi iz nje
 */
export const SCHEMA_VERSION = 10

interface Envelope {
  version: number
  savedAt: string
  offer: RestorableOffer
}

/** Sačuvana ponuda ističe — stara zona i datum polaska brzo postanu netačni. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function loadOffer(): RestorableOffer | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null

    const envelope: unknown = JSON.parse(raw)
    if (!isRecord(envelope) || envelope.version !== SCHEMA_VERSION) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }

    const savedAt = typeof envelope.savedAt === 'string' ? Date.parse(envelope.savedAt) : Number.NaN
    if (!Number.isFinite(savedAt) || Date.now() - savedAt > MAX_AGE_MS) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }

    /*
      `localStorage` je nepouzdan ulaz — korisnik ga može izmeniti, a starija
      verzija aplikacije je mogla upisati drugačiji oblik. `safeParse` odbija sve
      što ne odgovara šemi, bez izuzetka; ranije je isti posao radilo petnaest
      ručnih `if` provera koje je trebalo dopunjavati uz svako novo polje.
    */
    const parsed = restorableOfferSchema.safeParse(envelope.offer)
    const offer = parsed.success ? parsed.data : null
    // Vraćamo samo nedovršenu ponudu — na prvom i završnim koracima nema šta da se nastavi.
    if (!offer || offer.stepIndex <= 0 || offer.stepIndex >= LAST_STEP_INDEX) return null
    return offer
  } catch {
    return null
  }
}

export function saveOffer(offer: RestorableOffer): void {
  try {
    if (offer.stepIndex <= 0 || offer.stepIndex >= LAST_STEP_INDEX) {
      localStorage.removeItem(STORAGE_KEY)
      return
    }
    const envelope: Envelope = {
      version: SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      offer,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
  } catch {
    // Privatni režim ili popunjen prostor — čuvanje nije obavezno za rad.
  }
}

export function clearOffer(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // bez posledica
  }
}
