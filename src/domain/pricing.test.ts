import { describe, expect, it } from 'vitest'
import { add, money } from './money'
import {
  MAX_CANCELLATION_TRIP_PRICE,
  MAX_DAYS,
  MAX_TRAVELERS,
  MULTI_ENTRY_DAY_OPTIONS,
  PROMO_CODES,
  TARIFF,
  billableDays,
  cancellationPrice,
  insurableTripPrice,
  isCancellationAvailable,
  offer,
  promoDiscountRate,
} from './pricing'
import { AGE_BANDS, type AgeBand, type OfferInput } from './types'

/**
 * Osnovni ulaz namerno bira vrednosti čiji su koeficijenti 1 (individualni
 * paket, turističko putovanje, bez promo koda) — tako svaki test meri tačno onaj
 * činilac koji ispituje, a ne zbir svih.
 */
const base: OfferInput = {
  zone: 'eu',
  tripType: 'single',
  days: 7,
  travelers: [{ id: '1', age: '18-70', role: 'adult' }],
  plan: 'standard',
  cancellationCover: false,
  packageType: 'individual',
  tripPurpose: 'tourist',
  promoCode: '',
  daysUntilStart: 30,
  tripPrice: 0,
}

const withTravelers = (...ages: AgeBand[]): OfferInput => ({
  ...base,
  travelers: ages.map((age, i) => ({ id: String(i + 1), age, role: 'adult' as const })),
})

describe('offer', () => {
  it('reprodukuje tarifu iz prototipa: zona × dani × godine × plan − 5%', () => {
    // 210 × 7 × 1 × 1 = 1470 bruto; −5% = 1396.5 → 1397 (pola naviše)
    const q = offer(base)
    expect(q.grossTotal).toBe(1470)
    expect(q.discount).toBe(74) // round(1470 × 0.05) = round(73.5) = 74
    expect(q.total).toBe(1396)
  })

  it('primenjuje koeficijent nivoa pokrića', () => {
    const premium = offer({ ...base, plan: 'premium' })
    expect(premium.grossTotal).toBe(Math.round(210 * 7 * 2.85))
  })

  it('polisu sa više ulazaka tarifira po izabranom broju dana', () => {
    const days = MULTI_ENTRY_DAY_OPTIONS[1]
    const multi = offer({ ...base, tripType: 'multi', days })
    expect(multi.billableDays).toBe(days)
    expect(multi.grossTotal).toBe(Math.round(210 * days * TARIFF.tripTypeMultiplier.multi))
  })

  it('više ulazaka je skuplje od jednog ulaska za isti broj dana', () => {
    const single = offer({ ...base, days: 30 })
    const multi = offer({ ...base, tripType: 'multi', days: 30 })
    expect(multi.grossTotal).toBeGreaterThan(single.grossTotal)
  })

  it('ignoriše otkaz putovanja kod više ulazaka', () => {
    const multi = offer({ ...base, tripType: 'multi', cancellationCover: true })
    expect(multi.cancellationSupplement).toBe(0)
    expect(cancellationPrice({ ...base, tripType: 'multi' })).toBe(0)
  })

  it('doplatu za otkaz računa od cene aranžmana, ne od premije', () => {
    const tripPrice = 120_000
    const q = offer({ ...base, cancellationCover: true, tripPrice })
    expect(q.cancellationSupplement).toBe(money(tripPrice * TARIFF.cancellationRate))
    expect(q.grossTotal).toBe(q.baseTotal + q.cancellationSupplement)
  })

  it('otkaz bez unete cene aranžmana ništa ne naplaćuje', () => {
    const q = offer({ ...base, cancellationCover: true, tripPrice: 0 })
    expect(q.cancellationSupplement).toBe(0)
  })

  it('porodični paket je povoljniji po osobi od individualnog', () => {
    const family = offer({ ...base, packageType: 'family' })
    expect(family.grossTotal).toBe(Math.round(210 * 7 * TARIFF.packageMultiplier.family))
    expect(family.grossTotal).toBeLessThan(offer(base).grossTotal)
  })

  it('primenjuje koeficijente svih starosnih grupa', () => {
    for (const band of AGE_BANDS) {
      expect(offer(withTravelers(band)).grossTotal).toBe(
        Math.round(210 * 7 * TARIFF.ageMultiplier[band]),
      )
    }
  })

  it('primenjuje koeficijent svrhe putovanja', () => {
    expect(offer({ ...base, tripPurpose: 'competition' }).grossTotal).toBe(
      Math.round(210 * 7 * TARIFF.purposeMultiplier.competition),
    )
    expect(offer({ ...base, tripPurpose: 'business' }).grossTotal).toBe(
      Math.round(210 * 7 * TARIFF.purposeMultiplier.business),
    )
  })
})

describe('otkaz putovanja — rok pre početka', () => {
  it('nije dostupan kada je do početka ostalo manje od propisanog roka', () => {
    const late = { ...base, daysUntilStart: TARIFF.cancellationMinLeadDays - 1 }
    expect(isCancellationAvailable(late)).toBe(false)
    expect(cancellationPrice(late)).toBe(0)
    // Čak i kad je čekirano, doplata se ne naplaćuje.
    expect(offer({ ...late, cancellationCover: true }).cancellationSupplement).toBe(0)
  })

  it('dostupan je tačno na granici roka', () => {
    const onTime = { ...base, daysUntilStart: TARIFF.cancellationMinLeadDays, tripPrice: 80_000 }
    expect(isCancellationAvailable(onTime)).toBe(true)
    expect(cancellationPrice(onTime)).toBeGreaterThan(0)
  })

  it('više ulazaka ga nema ni kada je rok ispoštovan', () => {
    expect(isCancellationAvailable({ tripType: 'multi', daysUntilStart: 90 })).toBe(false)
  })
})

describe('cena aranžmana za otkaz putovanja', () => {
  it('odseca se na najveći iznos naknade', () => {
    const over = MAX_CANCELLATION_TRIP_PRICE + 100_000
    expect(insurableTripPrice(over)).toBe(MAX_CANCELLATION_TRIP_PRICE)
    // Skuplji aranžman se tarifira kao da košta tačno gornju granicu.
    expect(offer({ ...base, cancellationCover: true, tripPrice: over }).cancellationSupplement).toBe(
      offer({
        ...base,
        cancellationCover: true,
        tripPrice: MAX_CANCELLATION_TRIP_PRICE,
      }).cancellationSupplement,
    )
  })

  it('negativan i neispravan unos tretira kao nulu', () => {
    expect(insurableTripPrice(-5000)).toBe(0)
    expect(insurableTripPrice(Number.NaN)).toBe(0)
  })
})

describe('promo kod', () => {
  it('sabira se sa popustom za onlajn kupovinu umesto da se množi', () => {
    const code = Object.keys(PROMO_CODES)[0] as string
    const rate = PROMO_CODES[code] as number
    const q = offer({ ...base, promoCode: code })
    // 5% + promo, primenjeno na isti bruto iznos.
    expect(q.discount).toBe(
      money(q.grossTotal * TARIFF.onlineDiscount) + money(q.grossTotal * rate),
    )
    expect(q.total).toBe(q.grossTotal - q.discount)
  })

  it('ne razlikuje mala i velika slova ni suvišne razmake', () => {
    const code = Object.keys(PROMO_CODES)[0] as string
    expect(promoDiscountRate(`  ${code.toLowerCase()} `)).toBe(PROMO_CODES[code])
  })

  it('nepoznat kod ne menja cenu i ne dodaje stavku razrade', () => {
    const q = offer({ ...base, promoCode: 'NEPOSTOJECI' })
    expect(q.total).toBe(offer(base).total)
    expect(q.lines.some((l) => l.key === 'promo')).toBe(false)
  })
})

describe('slaganje iznosa — regresija na grešku iz prototipa', () => {
  const awkward = withTravelers('18-70', '0-18', '70-75')

  it('stavke razrade se sabiraju tačno u ukupan iznos', () => {
    const q = offer(awkward)
    const charges = q.lines.filter((l) => l.kind === 'charge').reduce((s, l) => s + l.amount, 0)
    const discounts = q.lines.filter((l) => l.kind === 'discount').reduce((s, l) => s + l.amount, 0)
    expect(charges - discounts).toBe(q.total)
  })

  it('cene po putniku se sabiraju tačno u ukupan iznos', () => {
    const q = offer(awkward)
    expect(add(...q.perTravelerNet)).toBe(q.total)
  })

  it('slaganje važi za sve kombinacije putnika, zona i planova', () => {
    // Iz `AGE_BANDS` i `MAX_TRAVELERS` — dodavanje nove grupe širi pokrivenost samo.
    for (const zone of ['eu', 'world', 'usa'] as const) {
      for (const plan of ['standard', 'premium'] as const) {
        for (const cancellationCover of [false, true]) {
          for (let n = 1; n <= MAX_TRAVELERS; n++) {
            const travelers = Array.from({ length: n }, (_, i) => ({
              id: String(i),
              role: 'adult' as const,
              age: AGE_BANDS[i % AGE_BANDS.length] as AgeBand,
            }))
            const q = offer({
              ...base,
              zone,
              plan,
              cancellationCover,
              // Cena aranžmana koja se ne deli lepo sa brojem putnika — baš tu
              // raspodela doplate može da promaši zbir za dinar.
              tripPrice: cancellationCover ? 97_333 : 0,
              travelers,
              days: 13,
            })
            expect(add(...q.perTravelerNet)).toBe(q.total)
            expect(q.baseTotal + q.cancellationSupplement - q.discount).toBe(q.total)
          }
        }
      }
    }
  })
})

describe('billableDays', () => {
  it('ograničava trajanje na dozvoljeni opseg', () => {
    expect(billableDays({ tripType: 'single', days: 0 })).toBe(1)
    expect(billableDays({ tripType: 'single', days: -5 })).toBe(1)
    expect(billableDays({ tripType: 'single', days: 500 })).toBe(MAX_DAYS)
  })

  it('prazan ili neispravan unos tretira kao jedan dan', () => {
    expect(billableDays({ tripType: 'single', days: Number.NaN })).toBe(1)
  })
})
