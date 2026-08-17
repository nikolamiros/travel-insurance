/** Validacija podataka ugovarača. Čiste funkcije — bez React-a i bez DOM-a. */


export const JMBG_LENGTH = 13

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

/**
 * Kontrolna cifra JMBG-a (mod 11).
 *
 * Prototip je proveravao samo dužinu od 13 cifara. Kontrolna cifra hvata
 * zamenjene i pogrešno otkucane cifre pre nego što podatak ode u izdavanje
 * polise, gde se ispravka plaća storniranjem.
 */
export function isValidJmbgChecksum(jmbg: string): boolean {
  const d = digitsOnly(jmbg)
  if (d.length !== JMBG_LENGTH) return false

  const n = [...d].map(Number)
  const weighted =
    7 * ((n[0] ?? 0) + (n[6] ?? 0)) +
    6 * ((n[1] ?? 0) + (n[7] ?? 0)) +
    5 * ((n[2] ?? 0) + (n[8] ?? 0)) +
    4 * ((n[3] ?? 0) + (n[9] ?? 0)) +
    3 * ((n[4] ?? 0) + (n[10] ?? 0)) +
    2 * ((n[5] ?? 0) + (n[11] ?? 0))

  const remainder = weighted % 11
  const control = remainder === 0 ? 0 : remainder === 1 ? 0 : 11 - remainder
  // Ostatak 1 ne daje ispravan JMBG ni po jednoj cifri.
  if (remainder === 1) return false
  return control === n[12]
}

/**
 * Strani državljanin nema matični broj, pa se u polje upisuje datum rođenja
 * (DDMMGGG) i **šest nula** — tako to traži i pravi sajt osiguravača.
 *
 * Takav zapis namerno **ne prolazi** kontrolnu cifru: za `0706991000000` mod-11
 * daje 3, a trinaesta cifra je 0. Zato se kod stranaca proverava oblik i datum,
 * a kontrolna cifra se preskače — nije reč o popuštanju provere nego o drugom
 * dokumentu.
 */
export const FOREIGN_JMBG_SUFFIX = '000000'

export function hasForeignJmbgShape(jmbg: string): boolean {
  const d = digitsOnly(jmbg)
  return d.length === JMBG_LENGTH && d.slice(7) === FOREIGN_JMBG_SUFFIX
}

/** Datum rođenja iz JMBG-a mora biti postojeći kalendarski datum. */
export function hasValidJmbgDate(jmbg: string): boolean {
  const d = digitsOnly(jmbg)
  if (d.length !== JMBG_LENGTH) return false

  const day = Number(d.slice(0, 2))
  const month = Number(d.slice(2, 4))
  const yyy = Number(d.slice(4, 7))
  // Treća cifra godine: 9xx → 1900-te, ostalo → 2000-te.
  const year = yyy >= 900 ? 1000 + yyy : 2000 + yyy

  if (month < 1 || month > 12 || day < 1) return false
  const date = new Date(year, month - 1, day)
  return date.getMonth() === month - 1 && date.getDate() === day
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim())
}

/**
 * Nacionalni broj: 8 ili 9 cifara iza pozivnog broja (`64 123 456` do
 * `64 123 4567`).
 *
 * Isti opseg pokriva i fiksni broj — pozivni broj mreže i pozivni broj grada su
 * podjednako dvocifreni (`11` Beograd, `21` Novi Sad), pa i grupisanje važi za
 * oba.
 */
const MIN_PHONE_DIGITS = 8
export const MAX_PHONE_DIGITS = 9

/**
 * Broj bez pozivnog broja, bez razmaka i bez nule iz mreže.
 *
 * Polje pozivni broj prikazuje kao nepromenljiv deo ispred unosa, pa se sve što
 * korisnik otkuca ili nalepi svodi na isti oblik — `+381 64…`, `0038164…` i
 * `064…` su isti broj. Bez ovoga bi nalepljen broj iz imenika dao `+381 +381 64`.
 */
export function nationalPhone(value: string): string {
  return digitsOnly(value)
    .replace(/^(00)?381/, '')
    // Vodeća nula je oznaka za pozivanje unutar mreže; uz pozivni broj se izostavlja.
    .replace(/^0+/, '')
    .slice(0, MAX_PHONE_DIGITS)
}

export function isValidPhone(value: string): boolean {
  return nationalPhone(value).length >= MIN_PHONE_DIGITS
}

/**
 * „64 123 4567" — grupe kao u imeniku: mreža, pa dva bloka.
 *
 * Devet cifara u nizu se ne čita, nego broji; sa razmacima se broj proverava
 * pogledom. Zapis je samo prikaz — u stanju stoje same cifre.
 */
export function formatPhone(digits: string): string {
  return [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5)].filter(Boolean).join(' ')
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0
}

/** Podaci o aranžmanu koje traži otkaz putovanja. */
export interface CancellationDetails {
  readonly agency: string
  readonly contract: string
  readonly tripPrice: number | ''
}

export type CancellationErrors = Partial<Record<keyof CancellationDetails, string>>

/**
 * Otkaz putovanja se ugovara uz aranžman, pa bez agencije, broja ugovora i cene
 * polisa ne može da se izda. Provera se pokreće samo kada je dodatak izabran.
 */
export function validateCancellation(details: CancellationDetails): CancellationErrors {
  const errors: CancellationErrors = {}
  if (!details.agency) errors.agency = 'Izaberite turističku agenciju.'
  if (!details.contract.trim()) errors.contract = 'Unesite broj ugovora.'
  if (details.tripPrice === '' || details.tripPrice <= 0) {
    errors.tripPrice = 'Unesite cenu putovanja.'
  }
  return errors
}
