/** Domenski tipovi ponude putnog osiguranja. Bez React zavisnosti. */

export type Zone = 'eu' | 'world' | 'usa'

/**
 * Broj ulazaka u zonu.
 *
 * `single` — jedno putovanje, trajanje se bira slobodno (1–365 dana).
 * `multi`  — polisa važi 12 meseci, a bira se ukupan broj dana provedenih na
 *            putovanjima („12 meseci · 30 dana"). Nema zasebne „godišnje polise";
 *            to je bio pojam iz prototipa koji pravi sajt ne koristi.
 */
export type TripType = 'single' | 'multi'
export type PlanId = 'standard' | 'premium'
export type PaymentMethod = 'card' | 'slip'

/**
 * Starosne grupe osiguranika — preuzete sa generali.rs.
 *
 * Granice se preklapaju namerno, tako ih pišu uslovi osiguranja („18 do 70
 * godina"). Identifikator je tehnički ključ, a tekst koji korisnik vidi stoji u
 * `shared/i18n/messages.ts`.
 */
export type AgeBand = '0-18' | '18-70' | '70-75' | '75-86' | '86+'

/**
 * Vrsta osiguravajućeg paketa — bira se na prvom koraku i određuje koliko
 * putnika polisa može da obuhvati. Sastav putnika se zadaje na sledećem koraku,
 * da prvi ekran ostane kratak na telefonu.
 */
export type PackageType = 'individual' | 'family'

/**
 * Svrha putovanja — spisak je preuzet sa generali.rs. Rizik raste od turističkog
 * ka sportskim i građevinskim radovima, pa svaka svrha ima svoj koeficijent.
 */
export type TripPurpose =
  | 'tourist'
  | 'touristSport'
  | 'business'
  | 'businessTemporaryWork'
  | 'competition'
  | 'businessConstruction'

/**
 * Uloga putnika na porodičnoj polisi.
 *
 * Deca su po uslovima uvek do 18 godina, pa im se starosna grupa ne bira —
 * postavlja se sama (`CHILD_AGE_BAND`). Time porodični obrazac ostaje kratak.
 */
export type TravelerRole = 'adult' | 'child'

export const TRIP_TYPES: readonly TripType[] = ['single', 'multi']
export const PAYMENT_METHODS: readonly PaymentMethod[] = ['card', 'slip']
export const TRAVELER_ROLES: readonly TravelerRole[] = ['adult', 'child']
export const ZONES: readonly Zone[] = ['eu', 'world', 'usa']
export const AGE_BANDS: readonly AgeBand[] = ['0-18', '18-70', '70-75', '75-86', '86+']
export const PLANS: readonly PlanId[] = ['standard', 'premium']
export const PACKAGE_TYPES: readonly PackageType[] = ['individual', 'family']
export const TRIP_PURPOSES: readonly TripPurpose[] = [
  'tourist',
  'touristSport',
  'business',
  'businessTemporaryWork',
  'competition',
  'businessConstruction',
]

export interface Traveler {
  readonly id: string
  readonly age: AgeBand
  readonly role: TravelerRole
}

/** Sve što određuje cenu — bez ijednog skrivenog ulaza. */
export interface OfferInput {
  readonly zone: Zone
  readonly tripType: TripType
  /** Broj dana putovanja; ignoriše se za godišnju polisu. */
  readonly days: number
  readonly travelers: readonly Traveler[]
  readonly plan: PlanId
  readonly cancellationCover: boolean
  /**
   * Cena aranžmana u dinarima — osnovica za doplatu za otkaz putovanja.
   * `0` kada otkaz nije izabran.
   */
  readonly tripPrice: number
  readonly packageType: PackageType
  readonly tripPurpose: TripPurpose
  /** Prazan string kada kod nije unet. */
  readonly promoCode: string
  /**
   * Broj dana od danas do početka putovanja.
   *
   * Namerno broj, a ne datum: otkaz putovanja ima rok („najmanje 15 dana pre
   * početka"), a da domen sam čita današnji datum, cena više ne bi bila čista
   * funkcija ulaza i testovi bi zavisili od dana kada se pokreću.
   */
  readonly daysUntilStart: number
}

export interface Country {
  readonly code: string
  readonly name: string
  readonly zone: Zone
}

/**
 * Državljanstvo ugovarača. Menja pravilo za JMBG i pokriće:
 * strani državljanin nije pokriven u zemlji svog državljanstva.
 */
export type Citizenship = 'domestic' | 'foreign' | 'dual'
export const CITIZENSHIPS: readonly Citizenship[] = ['domestic', 'foreign', 'dual']
