import { useCallback } from 'react'
import { formatRsd } from '@/domain/money'
import { hasErrors, validateCancellation } from '@/domain/validation'
import type { StepGateRef } from './stepGate'
import type { Quote } from './useQuote'
import { messages } from '@/shared/i18n/messages'
import { isCancellationAvailable } from '@/domain/pricing'
import { useOffer, useOfferDispatch } from './state/OfferProvider'
import { toOfferInput, type WizardState } from './state/offerReducer'

/**
 * Neizabrana polja prvog koraka, redom kojim stoje na ekranu.
 *
 * Redosled je deo ugovora: `BasicsStep` po njemu odvodi korisnika do **prvog**
 * problema, pa lista mora da prati raspored, a ne abecedu.
 */
export const BASICS_FIELDS = ['start-date', 'duration', 'zone', 'purpose'] as const
export type BasicsField = (typeof BASICS_FIELDS)[number]

export function missingBasics(
  state: Pick<WizardState, 'startDate' | 'days' | 'zone' | 'tripPurpose'>,
): BasicsField[] {
  return [
    state.startDate === null ? ('start-date' as const) : null,
    state.days === '' ? ('duration' as const) : null,
    state.zone === null ? ('zone' as const) : null,
    state.tripPurpose === null ? ('purpose' as const) : null,
  ].filter((field): field is BasicsField => field !== null)
}

export interface CtaState {
  readonly label: string
  readonly note: string | null
  readonly showArrow: boolean
  readonly canGoBack: boolean
  /** Čeka se odgovor servisa — dugme je zaključano i prikazuje vrtešku. */
  readonly loading: boolean
}

/**
 * Jedno mesto koje zna da li se sa trenutnog koraka sme dalje.
 *
 * `onRequestPayment` se poziva umesto prelaska na sledeći korak kada je tok
 * stigao do naplate — čarobnjak ne zna ništa o načinu plaćanja.
 */
export function useWizardNavigation(
  onRequestPayment: () => void,
  stepGate: StepGateRef,
  quote: Quote,
) {
  const { state, step, offer } = useOffer()
  const dispatch = useOfferDispatch()

  const cancellationOn = state.cancellationCover && isCancellationAvailable(toOfferInput(state))
  const cancellationErrors = validateCancellation({
    agency: state.cancellationAgency,
    contract: state.cancellationContract,
    tripPrice: state.tripPrice,
  })

  const goNext = useCallback(async () => {
    /*
      Prvi korak ne vodi samo dalje — njime se traži premija od servisa. Prelaz
      čeka odgovor, pa dugme mora da bude zaključano dok traje.
    */
    if (step === 'basics' && missingBasics(state).length === 0) {
      const arrived = await quote.request()
      if (arrived) dispatch({ type: 'next' })
      return
    }

    // Datum, zona i svrha nemaju podrazumevanu vrednost — pogrešna pretpostavka
    // se kod njih ne vidi na ekranu nego tek pri šteti.
    if (step === 'basics' && missingBasics(state).length > 0) {
      dispatch({ type: 'rejectStep' })
      return
    }
    /*
      Provera podataka ugovarača živi u samom ekranu (React Hook Form), pa se
      poziva kroz kapiju umesto da se čita iz `WizardState`. Ekran usput upisuje
      podatke u reducer — ali tek kad prođu.
    */
    if (step === 'details') {
      const passed = await stepGate.current?.()
      if (!passed) {
        dispatch({ type: 'rejectStep' })
        return
      }
      dispatch({ type: 'next' })
      return
    }
    // Nivo pokrića nema podrazumevanu vrednost — bez izbora nema ni premije.
    if (step === 'cover' && state.plan === null) {
      dispatch({ type: 'rejectStep' })
      return
    }
    // Otkaz putovanja bez podataka o aranžmanu ne može da se izda.
    if (step === 'cover' && cancellationOn && hasErrors(cancellationErrors)) {
      dispatch({ type: 'rejectStep' })
      return
    }
    if (step === 'pay') {
      if (!state.termsAccepted) {
        dispatch({ type: 'rejectStep' })
        return
      }
      onRequestPayment()
      return
    }
    dispatch({ type: 'next' })
  }, [
    step,
    stepGate,
    cancellationOn,
    cancellationErrors,
    quote,
    state,
    dispatch,
    onRequestPayment,
  ])

  const goBack = useCallback(() => dispatch({ type: 'back' }), [dispatch])

  const cta = ((): CtaState => {
    const canGoBack = state.stepIndex > 0 && step !== 'done'
    const loading = quote.status === 'loading'
    switch (step) {
      case 'cover':
        // Poruka o nedostajućem izboru stoji uz same kartice, ne ovde — greška
        // pripada kontroli koja je izaziva, a ne dugmetu na drugom kraju ekrana.
        return { label: messages.cover.nextCta, note: null, showArrow: true, canGoBack, loading }
      case 'details':
        return { label: messages.details.nextCta, note: null, showArrow: true, canGoBack, loading }
      case 'pay':
        return state.paymentMethod === 'card'
          ? {
              label: messages.pay.payCta(formatRsd(offer.total)),
              note: messages.pay.cardNote,
              showArrow: false,
              canGoBack,
              loading,
            }
          : {
              label: messages.pay.slipCta,
              note: messages.pay.slipNote,
              showArrow: false,
              canGoBack,
              loading,
            }
      case 'done':
        return { label: '', note: null, showArrow: false, canGoBack: false, loading }
      case 'basics':
        // Ne vodi samo dalje — ovim se traži premija, pa dugme to i kaže.
        return { label: messages.nav.calculate, note: null, showArrow: true, canGoBack, loading }
      default:
        return { label: messages.nav.next, note: null, showArrow: true, canGoBack, loading }
    }
  })()

  return { cta, goNext, goBack }
}
