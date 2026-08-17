import { add, allocate, formatAmount, money, subtract, type Money } from './money'
import type {
  AgeBand,
  PackageType,
  PlanId,
  OfferInput,
  TripPurpose,
  TripType,
  Zone,
} from './types'

/**
 * Tarifnik. Vrednosti su prenete 1:1 iz prototipa i držane na jednom mestu
 * kako bi se kasnije mogle zameniti odgovorom servisa bez diranja UI-ja.
 */
export const TARIFF = {
  /** Dnevna premija po zoni, u dinarima. */
  zoneDailyRate: { eu: 210, world: 300, usa: 380 } satisfies Record<Zone, number>,
  /** Koeficijent po starosnoj grupi. */
  ageMultiplier: {
    '0-18': 0.75,
    '18-70': 1,
    '70-75': 2.1,
    '75-86': 3.2,
    '86+': 4.5,
  } satisfies Record<AgeBand, number>,
  /** Koeficijent nivoa pokrića. */
  planMultiplier: { standard: 1, premium: 2.85 } satisfies Record<PlanId, number>,
  /** Koeficijent vrste paketa — porodična polisa nosi popust po osobi. */
  packageMultiplier: {
    individual: 1,
    family: 0.85,
  } satisfies Record<PackageType, number>,
  /**
   * Koeficijent svrhe putovanja. Rizik raste od turističkog ka takmičenju i
   * građevinskim radovima.
   *
   * TODO (potvrditi sa osiguravačem): tačne vrednosti. Spisak svrha je sa
   * generali.rs, koeficijenti su procena.
   */
  purposeMultiplier: {
    tourist: 1,
    touristSport: 1.4,
    business: 1.15,
    businessTemporaryWork: 1.6,
    competition: 1.8,
    businessConstruction: 2,
  } satisfies Record<TripPurpose, number>,
  /**
   * Koeficijent broja ulazaka. Polisa sa više ulazaka pokriva 12 meseci, pa isti
   * broj dana nosi veći rizik nego jedno putovanje.
   *
   * TODO (potvrditi sa osiguravačem): tačna vrednost za `multi`.
   */
  tripTypeMultiplier: { single: 1, multi: 1.35 } satisfies Record<TripType, number>,
  /**
   * Otkaz putovanja se tarifira kao udeo **cene aranžmana**, ne kao množilac
   * premije — osiguravač nadoknađuje uplaćeno putovanje, pa rizik nosi njegova
   * cena, a ne cena polise.
   *
   * TODO (potvrditi sa osiguravačem): tačna stopa.
   */
  cancellationRate: 0.045,
  /** Popust za onlajn kupovinu. */
  onlineDiscount: 0.05,
  /**
   * Otkaz putovanja se može ugovoriti samo ako je do početka ostalo bar ovoliko
   * dana. Pravilo je preuzeto sa generali.rs („najmanje 15 dana pre početka").
   */
  cancellationMinLeadDays: 15,
  /** Osigurana suma po nivou pokrića, u evrima. */
  sumInsuredEur: { standard: 40_000, premium: 150_000 } satisfies Record<PlanId, number>,
} as const

/** Dva roditelja/partnera + najviše petoro dece (uslov sa generali.rs). */
export const MAX_TRAVELERS = 7
export const MIN_DAYS = 1
export const MAX_DAYS = 365

/** Preseti trajanja za jedno putovanje; korisnik može i da unese svoj broj. */
export const SINGLE_TRIP_DAY_PRESETS = [3, 5, 7, 10, 15, 30] as const

/**
 * Ponuđeni broj dana za polisu sa više ulazaka. Polisa važi 12 meseci, a ovo je
 * ukupan broj dana provedenih na putovanjima. Vrednosti su sa generali.rs.
 */
export const MULTI_ENTRY_DAY_OPTIONS = [15, 30, 50, 60, 90, 120, 180] as const

/** Koliko meseci važi polisa sa više ulazaka. */
export const MULTI_ENTRY_MONTHS = 12

/**
 * Najveći iznos naknade za otkaz individualnog putovanja, u dinarima.
 * Skuplji aranžman se može osigurati, ali se tarifira i nadoknađuje do ovog
 * iznosa. Vrednost je sa generali.rs.
 */
export const MAX_CANCELLATION_TRIP_PRICE = 350_000

/**
 * Sastav porodične polise, po uslovu sa generali.rs: „partneri ili najmanje
 * jedan roditelj/staratelj i najviše petoro dece do 18 godina starosti".
 */
export const FAMILY_LIMITS = {
  adults: { min: 1, max: 2 },
  children: { min: 0, max: 5 },
} as const

/** Deca su po uslovima uvek do 18 godina, pa im se starosna grupa ne bira. */
export const CHILD_AGE_BAND: AgeBand = '0-18'

/**
 * Koliko putnika dozvoljava koja vrsta paketa.
 *
 * Individualna polisa je uvek jedan putnik — zato se na prvom koraku bira
 * paket, a lista putnika se tome prilagođava, a ne obrnuto.
 */
export const TRAVELERS_PER_PACKAGE = {
  individual: { min: 1, max: 1 },
  family: { min: FAMILY_LIMITS.adults.min, max: MAX_TRAVELERS },
} as const satisfies Record<PackageType, { min: number; max: number }>

/**
 * Promo kodovi i popust koji nose, kao udeo (0.10 = 10%).
 *
 * Privremeno u kodu — u produkciji ovo proverava servis, jer kod koji se vidi u
 * `bundle`-u svako može da pročita. Vidi odeljak „Pre produkcije" u README-u.
 */
export const PROMO_CODES: Readonly<Record<string, number>> = {
  LETO2026: 0.1,
  PORODICA: 0.15,
}

/** Popust za uneti promo kod; 0 ako kod ne postoji. Ne razlikuje mala i velika slova. */
export function promoDiscountRate(code: string): number {
  return PROMO_CODES[code.trim().toUpperCase()] ?? 0
}

/** Stavka razrade cene, onako kako se prikazuje korisniku. */
export interface OfferLine {
  readonly key: string
  readonly label: string
  readonly note?: string
  readonly amount: Money
  readonly kind: 'charge' | 'discount'
}

export interface Offer {
  /** Bruto po putniku, pre popusta, uključujući otkaz ako je izabran. */
  readonly perTravelerGross: readonly Money[]
  /** Neto po putniku — zbir je uvek tačno `total`. */
  readonly perTravelerNet: readonly Money[]
  readonly baseTotal: Money
  readonly cancellationSupplement: Money
  readonly grossTotal: Money
  readonly discount: Money
  readonly total: Money
  readonly billableDays: number
  readonly lines: readonly OfferLine[]
}

/**
 * Otkaz putovanja je moguć samo uz polisu za jedno putovanje i samo ako je do
 * početka ostalo najmanje `cancellationMinLeadDays` dana.
 */
export function isCancellationAvailable(
  input: Pick<OfferInput, 'tripType' | 'daysUntilStart'>,
): boolean {
  return (
    input.tripType === 'single' && input.daysUntilStart >= TARIFF.cancellationMinLeadDays
  )
}

/**
 * Obračunski broj dana.
 *
 * Oba tipa polise se tarifiraju po stvarno izabranom broju dana — kod polise sa
 * više ulazaka to je ukupan broj dana u toku 12 meseci, pa je razlika u riziku
 * pokrivena koeficijentom `tripTypeMultiplier`, a ne izmišljenim brojem dana.
 */
export function billableDays(input: Pick<OfferInput, 'tripType' | 'days'>): number {
  const d = Math.trunc(input.days)
  if (!Number.isFinite(d) || d < MIN_DAYS) return MIN_DAYS
  return Math.min(MAX_DAYS, d)
}

/** Bruto premija jednog putnika, pre zaokruživanja. Bez otkaza putovanja. */
function rawTravelerPremium(input: OfferInput, age: AgeBand): number {
  const rate = TARIFF.zoneDailyRate[input.zone]
  const days = billableDays(input)
  return (
    rate *
    days *
    TARIFF.ageMultiplier[age] *
    TARIFF.planMultiplier[input.plan] *
    TARIFF.packageMultiplier[input.packageType] *
    TARIFF.purposeMultiplier[input.tripPurpose] *
    TARIFF.tripTypeMultiplier[input.tripType]
  )
}

/** Cena aranžmana koja ulazi u obračun — odsečena na gornju granicu naknade. */
export function insurableTripPrice(tripPrice: number): number {
  if (!Number.isFinite(tripPrice) || tripPrice <= 0) return 0
  return Math.min(Math.trunc(tripPrice), MAX_CANCELLATION_TRIP_PRICE)
}

/**
 * Doplata za otkaz putovanja — udeo cene aranžmana.
 *
 * Naplaćuje se za celu polisu, ne po putniku: nadoknađuje se jedan aranžman.
 */
export function cancellationPrice(input: OfferInput): Money {
  if (!isCancellationAvailable(input)) return money(0)
  return money(insurableTripPrice(input.tripPrice) * TARIFF.cancellationRate)
}

/**
 * Izračunava kompletnu ponudu.
 *
 * Garancija: `baseTotal + cancellationSupplement − discount === total`, i
 * `sum(perTravelerNet) === total`. Nijedan prikazani zbir ne može da odstupi.
 */
export function offer(input: OfferInput): Offer {
  const perTravelerBase = input.travelers.map((t) => money(rawTravelerPremium(input, t.age)))

  const baseTotal = add(...perTravelerBase)
  const cancellationSupplement = input.cancellationCover ? cancellationPrice(input) : money(0)
  const grossTotal = add(baseTotal, cancellationSupplement)

  // Doplata za otkaz je jedna za celu polisu, pa se putnicima raspoređuje
  // srazmerno njihovim premijama — zbir po putniku ostaje tačno `grossTotal`.
  const perTravelerGross = allocate(grossTotal, perTravelerBase)

  // Popusti se sabiraju pa primenjuju jednom, umesto da se lančano množe —
  // tako 5% + 10% daje tačno 15%, što je ono što korisnik očekuje da vidi.
  const promoRate = promoDiscountRate(input.promoCode)
  const promoDiscount = money(grossTotal * promoRate)
  const onlineDiscount = money(grossTotal * TARIFF.onlineDiscount)
  const discount = add(onlineDiscount, promoDiscount)
  const total = subtract(grossTotal, discount)

  // Popust se raspoređuje tako da zbir cena po putniku bude tačno `total`.
  const perTravelerNet = allocate(total, perTravelerGross)

  const lines: OfferLine[] = perTravelerBase.map((amount, i) => ({
    key: `traveler-${input.travelers[i]?.id ?? i}`,
    label: `Putnik ${i + 1}`,
    amount,
    kind: 'charge' as const,
  }))

  if (cancellationSupplement > 0) {
    lines.push({
      key: 'cancellation',
      label: 'Otkaz putovanja',
      note: 'za sve putnike',
      amount: cancellationSupplement,
      kind: 'charge',
    })
  }

  lines.push({
    key: 'discount',
    label: 'Popust za onlajn kupovinu',
    note: `−${formatAmount(money(TARIFF.onlineDiscount * 100))}%`,
    amount: onlineDiscount,
    kind: 'discount',
  })

  if (promoDiscount > 0) {
    lines.push({
      key: 'promo',
      label: 'Promo kod',
      note: `${input.promoCode.trim().toUpperCase()} · −${formatAmount(money(promoRate * 100))}%`,
      amount: promoDiscount,
      kind: 'discount',
    })
  }

  return {
    perTravelerGross,
    perTravelerNet,
    baseTotal,
    cancellationSupplement,
    grossTotal,
    discount,
    total,
    billableDays: billableDays(input),
    lines,
  }
}

/** Ukupna cena za dati nivo pokrića — za poređenje planova na ekranu. */
export function totalForPlan(input: OfferInput, plan: PlanId): Money {
  return offer({ ...input, plan }).total
}
