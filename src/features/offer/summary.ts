import { ZONE_NAMES, countryByCode } from '@/domain/countries'
import { formatRange } from '@/domain/dates'
import { TARIFF, isCancellationAvailable, promoDiscountRate } from '@/domain/pricing'
import { messages } from '@/shared/i18n/messages'
import type { PlanId } from '@/domain/types'
import { adultsOf, childrenOf, toOfferInput, type WizardState } from './state/offerReducer'

export interface SummaryRow {
  readonly key: string
  readonly label: string
  readonly value: string
}

const { summary: t, travelers: tr, cover, dates } = messages

/** Prazno dok paket nije izabran — svi pozivaoci su iza koraka pokrića. */
export function planName(plan: PlanId | null): string {
  return plan ? cover.plans[plan].name : ''
}

export function travelerCountLabel(count: number): string {
  return t.travelerCount(count)
}

/** Redovi sažetka — isti sadržaj u bočnoj koloni i na ekranu plaćanja. */
export function buildSummaryRows(state: WizardState, startDate: Date, endDate: Date): SummaryRow[] {
  // Porodica se čita po sastavu; kod jednog putnika sastav ne znači ništa, pa
  // se prikazuje njegova starosna grupa.
  const children = childrenOf(state.travelers).length
  const travelersValue =
    state.packageType === 'family'
      ? [tr.adultCount(adultsOf(state.travelers).length), children > 0 && tr.childCount(children)]
          .filter(Boolean)
          .join(' · ')
      : `${travelerCountLabel(state.travelers.length)} · ${tr.ageLabels[state.travelers[0]?.age ?? '18-70']}`

  const cancellationOn = state.cancellationCover && isCancellationAvailable(toOfferInput(state))
  const promoRate = promoDiscountRate(state.promoCode)

  /*
    Datum, zona i svrha se pojavljuju tek kad ih korisnik izabere — isto pravilo
    kao za nivo pokrića. Vrsta osiguranja i putnici imaju podrazumevane
    vrednosti, pa stoje od početka: one jesu odgovor, samo unapred ponuđen.
  */
  const chosen: SummaryRow[] = [
    // Period traži oba kraja — bez trajanja nema šta da se prikaže kao raspon.
    ...(state.startDate && state.days !== ''
      ? [{ key: 'period', label: t.period, value: formatRange(startDate, endDate) }]
      : []),
    ...destinationRows(state),
    { key: 'packageType', label: t.packageType, value: dates.packages[state.packageType].label },
    { key: 'travelers', label: t.travelers, value: travelersValue },
    ...(state.tripPurpose
      ? [{ key: 'purpose', label: t.purpose, value: dates.purposes[state.tripPurpose] }]
      : []),
  ]

  /*
    Nivo pokrića, otkaz i popust se pojavljuju tek kad je paket izabran.
    Ranije su stajali od prvog koraka i tvrdili izbore koje korisnik nije
    napravio — „Standard" je bila podrazumevana vrednost, a „Otkaz: Ne" odgovor
    na pitanje koje mu još nije postavljeno.

    Uslov je **izbor**, a ne tekući korak: povratak na prvi korak ne poništava
    odluku, pa red jednom prikazan više ne nestaje. Zato ovo radi i na ekranu
    plaćanja, koji deli iste redove.
  */
  if (state.plan === null) return chosen

  const sumInsured = TARIFF.sumInsuredEur[state.plan].toLocaleString('sr-RS')

  return [
    ...chosen,
    { key: 'plan', label: t.plan, value: `${planName(state.plan)} · ${sumInsured} EUR` },
    { key: 'cancellation', label: t.cancellation, value: cancellationOn ? t.yes : t.no },
    {
      key: 'discount',
      label: t.discount,
      value: promoRate > 0 ? t.discountWithPromo(Math.round(promoRate * 100)) : t.discountValue,
    },
  ]
}

/**
 * Zemlja sa zonom koju određuje („Austrija · Evropa") — zona ostaje vidljiva
 * jer od nje zavisi pokriće. Bez zemlje (više zemalja) stoji sama zona.
 */
function destinationRows(state: WizardState): SummaryRow[] {
  if (!state.zone) return []
  const country = state.destination ? countryByCode(state.destination) : undefined
  return country
    ? [
        {
          key: 'destination',
          label: t.destination,
          value: `${country.name} · ${ZONE_NAMES[state.zone]}`,
        },
      ]
    : [{ key: 'zone', label: t.zone, value: ZONE_NAMES[state.zone] }]
}
