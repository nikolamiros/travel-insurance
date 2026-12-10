import { daysUntil, fromIso } from '@/domain/dates'
import { countryByCode } from '@/domain/countries'
import {
  CHILD_AGE_BAND,
  FAMILY_LIMITS,
  MAX_DAYS,
  MIN_DAYS,
  MULTI_ENTRY_DAY_OPTIONS,
} from '@/domain/pricing'
import type {
  AgeBand,
  PackageType,
  PaymentMethod,
  PlanId,
  OfferInput,
  Traveler,
  TravelerRole,
  TripPurpose,
  TripType,
  Zone,
} from '@/domain/types'
import type { HolderDetails } from '@/domain/schemas/holder'
import { LAST_STEP_INDEX, stepAt, type StepId } from './steps'
import type { RestorableOffer } from './restorableOffer'

/** Polja o aranžmanu koja prati otkaz putovanja. */
export type CancellationField = 'cancellationAgency' | 'cancellationContract' | 'tripPrice'

export interface WizardState {
  readonly stepIndex: number
  /** Smer poslednjeg prelaza — određuje stranu sa koje ekran uleće. */
  readonly direction: 1 | -1

  /*
    — Ponuda (sme da se čuva na uređaju) —

    `null` znači „korisnik još nije izabrao" i nije isto što i podrazumevana
    vrednost. Tako stoje tačno ona polja kod kojih se pogrešna pretpostavka
    **ne vidi na ekranu nego tek pri šteti**: datum početka, zona i svrha
    putovanja (uz nivo pokrića na sledećem koraku).

    Trajanje, broj ulazaka i sastav putnika zadržavaju podrazumevane vrednosti —
    tamo se greška vidi odmah („Pokriće do 25.08.", „1 putnik"), pa pretpostavka
    štedi vreme umesto da ga krade.
  */
  readonly startDate: string | null
  readonly days: number | ''
  readonly customDays: boolean
  readonly tripType: TripType
  /**
   * Zemlja putovanja (ISO kod). Kad je izabrana, ona određuje `zone` — korisnik
   * ne mora da zna kako osiguravač razvrstava zemlje. `null` uz izabranu zonu
   * znači putovanje kroz više zemalja: tada se bira sama zona.
   */
  readonly destination: string | null
  readonly zone: Zone | null
  readonly packageType: PackageType
  readonly travelers: readonly Traveler[]
  readonly tripPurpose: TripPurpose | null
  readonly promoCode: string
  /**
   * `null` dok korisnik ne izabere — nije isto što i „izabrao je Standard".
   *
   * Bez te razlike sažetak ne može da bude iskren: prikazivao bi „Nivo pokrića:
   * Standard" na prvom koraku, gde to pitanje još nije ni postavljeno. Ista
   * razlika stoji i u ugovoru prema servisu za tarifiranje — zahtev sa prvog
   * koraka **nema** paket, a odgovor vraća cenu za obe varijante.
   */
  readonly plan: PlanId | null
  readonly cancellationCover: boolean
  /** Podaci o aranžmanu — traže se tek kada je otkaz putovanja izabran. */
  readonly cancellationAgency: string
  readonly cancellationContract: string
  readonly tripPrice: number | ''
  readonly paymentMethod: PaymentMethod

  // — Podaci ugovarača (NIKAD se ne čuvaju) —
  readonly holder: HolderDetails
  readonly termsAccepted: boolean

  // — Prolazno stanje —
  readonly showErrors: boolean
  readonly resumed: boolean
  /** Raste sa svakim odbijenim pokušajem — pokreće „shake" na dugmetu. */
  readonly rejectedAttempts: number
  readonly expandedPlan: PlanId | null
}

let travelerSeq = 0
export function newTraveler(role: TravelerRole = 'adult', age?: AgeBand): Traveler {
  travelerSeq += 1
  return {
    id: `t${travelerSeq}`,
    role,
    age: age ?? (role === 'child' ? CHILD_AGE_BAND : '18-70'),
  }
}

export function initialState(): WizardState {
  return {
    stepIndex: 0,
    direction: 1,
    startDate: null,
    days: '',
    customDays: false,
    tripType: 'single',
    destination: null,
    zone: null,
    packageType: 'individual',
    travelers: [newTraveler('adult')],
    tripPurpose: null,
    promoCode: '',
    plan: null,
    cancellationCover: false,
    cancellationAgency: '',
    cancellationContract: '',
    tripPrice: '',
    paymentMethod: 'card',
    holder: {
      // Podrazumevano srpsko: greška je ovde vidljiva odmah — strani JMBG ne
      // prolazi kontrolnu cifru, pa se pogrešan izbor prijavljuje na sledećem polju.
      citizenship: 'domestic',
      citizenshipCountry: '',
      name: '',
      surname: '',
      email: '',
      // Bez pozivnog broja — on je nepromenljiv deo polja, ne unos.
      phone: '',
      jmbg: '',
      street: '',
      houseNumber: '',
      city: '',
      municipality: '',
      postalCode: '',
    },
    termsAccepted: false,
    showErrors: false,
    resumed: false,
    rejectedAttempts: 0,
    expandedPlan: null,
  }
}

export type WizardAction =
  | { type: 'goToStep'; index: number }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'rejectStep' }
  | { type: 'setStartDate'; iso: string }
  | { type: 'setDays'; days: number | ''; custom?: boolean }
  | { type: 'toggleCustomDays' }
  | { type: 'setTripType'; tripType: TripType }
  | { type: 'setDestination'; code: string }
  | { type: 'clearDestination' }
  | { type: 'setZone'; zone: Zone }
  | { type: 'setPackageType'; packageType: PackageType }
  | { type: 'setTripPurpose'; purpose: TripPurpose }
  | { type: 'setPromoCode'; code: string }
  | { type: 'setFamilyCount'; role: TravelerRole; count: number }
  | { type: 'setTravelerAge'; id: string; age: AgeBand }
  | { type: 'setPlan'; plan: PlanId }
  | { type: 'toggleExpandedPlan'; plan: PlanId }
  | { type: 'setCancellationCover'; enabled: boolean }
  | { type: 'setCancellationField'; field: CancellationField; value: string }
  | { type: 'setPaymentMethod'; method: PaymentMethod }
  /*
    Ceo objekat odjednom, a ne polje po polje: podatke ugovarača drži React Hook
    Form i predaje ih tek kad prođu proveru. Reducer time prestaje da bude
    „drugi izvor istine" za taj ekran.
  */
  | { type: 'setHolder'; holder: HolderDetails }
  | { type: 'setTermsAccepted'; accepted: boolean }
  | { type: 'restoreOffer'; snapshot: RestorableOffer }
  | { type: 'dismissResume' }
  | { type: 'restart' }

export function toRestorableOffer(state: WizardState): RestorableOffer {
  return {
    stepIndex: state.stepIndex,
    startDate: state.startDate,
    days: state.days,
    customDays: state.customDays,
    tripType: state.tripType,
    destination: state.destination,
    zone: state.zone,
    packageType: state.packageType,
    travelers: state.travelers,
    tripPurpose: state.tripPurpose,
    promoCode: state.promoCode,
    plan: state.plan,
    cancellationCover: state.cancellationCover,
    cancellationAgency: state.cancellationAgency,
    cancellationContract: state.cancellationContract,
    tripPrice: state.tripPrice,
    paymentMethod: state.paymentMethod,
  }
}

export const adultsOf = (travelers: readonly Traveler[]) =>
  travelers.filter((t) => t.role === 'adult')

export const childrenOf = (travelers: readonly Traveler[]) =>
  travelers.filter((t) => t.role === 'child')

/**
 * Postavlja broj putnika date uloge, čuvajući već izabrane godine.
 *
 * Odrasli se drže ispred dece da bi redosled na ekranu i u razradi cene bio
 * predvidiv bez obzira na redosled klikanja.
 */
function setRoleCount(
  travelers: readonly Traveler[],
  role: TravelerRole,
  count: number,
): readonly Traveler[] {
  const current = travelers.filter((t) => t.role === role)
  const others = travelers.filter((t) => t.role !== role)
  const next =
    count > current.length
      ? [...current, ...Array.from({ length: count - current.length }, () => newTraveler(role))]
      : current.slice(0, count)
  return role === 'adult' ? [...next, ...others] : [...others, ...next]
}

/**
 * Usklađuje listu putnika sa izabranim paketom.
 *
 * Individualna polisa je uvek jedan odrasli putnik. Porodična zadržava zatečene
 * odrasle (najviše dva) i decu, pa promena paketa ne briše već unete godine.
 */
function fitTravelersToPackage(
  travelers: readonly Traveler[],
  packageType: PackageType,
): readonly Traveler[] {
  if (packageType === 'individual') {
    return [adultsOf(travelers)[0] ?? newTraveler('adult')]
  }
  const adults = Math.min(
    Math.max(adultsOf(travelers).length, FAMILY_LIMITS.adults.min),
    FAMILY_LIMITS.adults.max,
  )
  const children = Math.min(childrenOf(travelers).length, FAMILY_LIMITS.children.max)
  return setRoleCount(setRoleCount(travelers, 'adult', adults), 'child', children)
}

/**
 * Kaskada adrese, sa poništavanjem nizvodnih polja.
 *
 * Bez toga ostaje ulica iz prethodnog grada — klasična greška kaskadnih lista
 * koja prolazi kroz validaciju jer su sva polja popunjena, a adresa ne postoji.
 *
 * Kada izabrani grad ima samo jednu opštinu, ona se postavlja sama: pitanje bez
 * izbora nije pitanje, pa se taj korak korisniku i ne prikazuje.
 */
function clampDays(value: number): number {
  return Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.trunc(value)))
}

/**
 * Usklađuje trajanje sa izabranim brojem ulazaka.
 *
 * Više ulazaka nudi zatvoren spisak paketa, pa slobodno uneto trajanje (npr. 7
 * dana) tamo nije ponuđena opcija — bira se najbliži veći paket. Povratak na
 * jedan ulazak ne dira vrednost, jer je tamo svaki broj dozvoljen.
 */
function fitDaysToTripType(days: number | '', tripType: TripType): number | '' {
  // Neizabrano ostaje neizabrano — promena broja ulazaka ne sme da izabere
  // trajanje umesto korisnika.
  if (tripType === 'single' || days === '') return days
  return MULTI_ENTRY_DAY_OPTIONS.find((option) => option >= days) ?? DEFAULT_MULTI_ENTRY_DAYS
}

/** Najveći ponuđeni paket — koristi se kad traženo trajanje premašuje spisak. */
const DEFAULT_MULTI_ENTRY_DAYS =
  MULTI_ENTRY_DAY_OPTIONS[MULTI_ENTRY_DAY_OPTIONS.length - 1] ?? 180

function move(state: WizardState, index: number): WizardState {
  const next = Math.min(Math.max(index, 0), LAST_STEP_INDEX)
  return {
    ...state,
    stepIndex: next,
    direction: next < state.stepIndex ? -1 : 1,
    showErrors: false,
    resumed: false,
  }
}

/**
 * Svaka izmena podataka gasi prikaz grešaka.
 *
 * Bez toga crveni okvir **skače na sledeće polje** čim se prethodno popuni:
 * izabereš grad, a opština odmah pocrveni. Ispada da aplikacija kažnjava
 * napredak. Greške se ponovo računaju na sledeći pokušaj („Nastavite").
 */
export function offerReducer(state: WizardState, action: WizardAction): WizardState {
  const next = reduce(state, action)
  if (action.type === 'rejectStep' || !next.showErrors) return next
  return { ...next, showErrors: false }
}

function reduce(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'goToStep':
      return move(state, action.index)
    case 'next':
      return move(state, state.stepIndex + 1)
    case 'back':
      return move(state, state.stepIndex - 1)

    case 'rejectStep':
      return { ...state, showErrors: true, rejectedAttempts: state.rejectedAttempts + 1 }

    case 'setStartDate':
      return { ...state, startDate: action.iso }

    case 'setDays':
      return {
        ...state,
        days: action.days === '' ? '' : clampDays(action.days),
        customDays: action.custom ?? state.customDays,
      }

    case 'toggleCustomDays':
      return { ...state, customDays: !state.customDays }

    case 'setTripType':
      return {
        ...state,
        tripType: action.tripType,
        days: fitDaysToTripType(state.days, action.tripType),
        // Slobodan unos postoji samo kod jednog ulaska.
        customDays: action.tripType === 'multi' ? false : state.customDays,
      }

    case 'setDestination': {
      const country = countryByCode(action.code)
      if (!country) return state
      // Zona stiže iz šifarnika, zajedno sa zemljom — dva izbora ne mogu da se raziđu.
      return { ...state, destination: country.code, zone: country.zone }
    }

    case 'clearDestination':
      // Brisanjem zemlje nestaje i zona koju je ona odredila: „nije izabrano".
      return { ...state, destination: null, zone: null }

    case 'setZone':
      // Zona izabrana ručno važi za više zemalja, pa jedna zemlja više ne stoji.
      return { ...state, zone: action.zone, destination: null }

    case 'setPackageType':
      return {
        ...state,
        packageType: action.packageType,
        travelers: fitTravelersToPackage(state.travelers, action.packageType),
      }

    case 'setTripPurpose':
      return { ...state, tripPurpose: action.purpose }

    case 'setPromoCode':
      return { ...state, promoCode: action.code }

    case 'setFamilyCount': {
      // Brojači postoje samo na porodičnoj polisi.
      if (state.packageType !== 'family') return state
      const { min, max } = FAMILY_LIMITS[action.role === 'adult' ? 'adults' : 'children']
      const count = Math.min(max, Math.max(min, Math.trunc(action.count)))
      return { ...state, travelers: setRoleCount(state.travelers, action.role, count) }
    }

    case 'setTravelerAge':
      return {
        ...state,
        travelers: state.travelers.map((t) => (t.id === action.id ? { ...t, age: action.age } : t)),
      }

    case 'setPlan':
      return { ...state, plan: action.plan }

    case 'toggleExpandedPlan':
      return { ...state, expandedPlan: state.expandedPlan === action.plan ? null : action.plan }

    case 'setCancellationCover':
      return { ...state, cancellationCover: action.enabled }

    case 'setCancellationField': {
      if (action.field !== 'tripPrice') return { ...state, [action.field]: action.value }
      // Cena aranžmana je broj; prazno polje se čuva kao '' dok se kuca.
      const digits = action.value.replace(/\D/g, '')
      return { ...state, tripPrice: digits === '' ? '' : Number(digits) }
    }

    case 'setPaymentMethod':
      return { ...state, paymentMethod: action.method }

    case 'setHolder':
      return { ...state, holder: action.holder }

    case 'setTermsAccepted':
      return { ...state, termsAccepted: action.accepted }

    case 'restoreOffer':
      return { ...state, ...action.snapshot, resumed: true, direction: 1 }

    case 'dismissResume':
      return { ...state, resumed: false }

    case 'restart':
      return { ...initialState(), direction: -1 }
  }
}

/**
 * Vrednosti kojima se računa dok korisnik nije izabrao.
 *
 * Tarifiranju su obavezan ulaz, ali dobijeni iznos se **ne prikazuje**: cena se
 * krije dok nivo pokrića nije izabran, a dotle su i ova polja već popunjena —
 * čarobnjak ne pušta sa prvog koraka bez njih. Postoje samo da bi `offer()`
 * ostao totalna funkcija; kad cenu bude vraćao servis, poziv se ionako neće
 * desiti pre nego što korisnik opiše putovanje.
 */
const PLAN_BEFORE_CHOICE: PlanId = 'standard'
const ZONE_BEFORE_CHOICE: Zone = 'eu'
const PURPOSE_BEFORE_CHOICE: TripPurpose = 'tourist'

/** Izabrani datum kao `Date`, ili `null` dok ga nema. */
export function startDateOf(state: Pick<WizardState, 'startDate'>): Date | null {
  return state.startDate ? fromIso(state.startDate) : null
}

/** Prevodi stanje čarobnjaka u ulaz za tarifiranje. */
export function toOfferInput(state: WizardState): OfferInput {
  return {
    zone: state.zone ?? ZONE_BEFORE_CHOICE,
    tripType: state.tripType,
    days: state.days === '' ? MIN_DAYS : state.days,
    travelers: state.travelers,
    plan: state.plan ?? PLAN_BEFORE_CHOICE,
    cancellationCover: state.cancellationCover,
    tripPrice: state.tripPrice === '' ? 0 : state.tripPrice,
    packageType: state.packageType,
    tripPurpose: state.tripPurpose ?? PURPOSE_BEFORE_CHOICE,
    promoCode: state.promoCode,
    daysUntilStart: daysUntil(startDateOf(state)),
  }
}

export function currentStep(state: WizardState): StepId {
  return stepAt(state.stepIndex)
}
