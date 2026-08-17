import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react'
import { coverageEnd, today } from '@/domain/dates'
import { offer as computeOffer, type Offer } from '@/domain/pricing'
import { clearOffer, loadOffer, saveOffer } from './persistence'
import {
  currentStep,
  initialState,
  startDateOf,
  toOfferInput,
  toRestorableOffer,
  offerReducer,
} from './offerReducer'
import type { WizardAction, WizardState } from './offerReducer'
import type { StepId } from './steps'

/*
  Bez `holderErrors`: podatke ugovarača drži React Hook Form na svom ekranu i
  predaje ih reduceru tek kad prođu proveru. Greška izračunata iz `state.holder`
  bila bi zastarela u svakom trenutku dok se korak popunjava.
*/
interface OfferContextValue {
  readonly state: WizardState
  readonly step: StepId
  readonly offer: Offer
  readonly startDate: Date
  readonly endDate: Date
}

const StateContext = createContext<OfferContextValue | null>(null)
const DispatchContext = createContext<((action: WizardAction) => void) | null>(null)

/** Upis u `localStorage` se odlaže — inače bi svaki pritisak tastera pisao na disk. */
const PERSIST_DEBOUNCE_MS = 400

export function OfferProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(offerReducer, undefined, initialState)
  const restoreAttempted = useRef(false)

  // Nedovršena ponuda se učitava jednom, posle prvog prikaza.
  useEffect(() => {
    if (restoreAttempted.current) return
    restoreAttempted.current = true
    const snapshot = loadOffer()
    if (snapshot) dispatch({ type: 'restoreOffer', snapshot })
  }, [])

  useEffect(() => {
    // Snimak se pravi unutar effect-a; da se računa u telu komponente, novi
    // objekat pri svakom renderu bi bespotrebno restartovao tajmer.
    const handle = window.setTimeout(() => saveOffer(toRestorableOffer(state)), PERSIST_DEBOUNCE_MS)
    return () => window.clearTimeout(handle)
  }, [state])

  const step = currentStep(state)

  // Završen tok briše sačuvanu ponudu — nema šta da se nastavi.
  useEffect(() => {
    if (step === 'done') clearOffer()
  }, [step])

  // Novi korak uvek počinje od vrha strane.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [state.stepIndex])

  const value = useMemo<OfferContextValue>(() => {
    const input = toOfferInput(state)
    // Dok datum nije izabran, izvedeni period služi samo računu — sažetak ga ne
    // prikazuje, a kalendar dobija `state.startDate` i ostaje prazan.
    const start = startDateOf(state) ?? today()
    return {
      state,
      step: currentStep(state),
      offer: computeOffer(input),
      startDate: start,
      endDate: coverageEnd(start, input.days, input.tripType),
    }
  }, [state])

  return (
    <DispatchContext.Provider value={dispatch}>
      <StateContext.Provider value={value}>{children}</StateContext.Provider>
    </DispatchContext.Provider>
  )
}

export function useOffer(): OfferContextValue {
  const value = useContext(StateContext)
  if (!value) throw new Error('useOffer se mora koristiti unutar <OfferProvider>.')
  return value
}

export function useOfferDispatch(): (action: WizardAction) => void {
  const dispatch = useContext(DispatchContext)
  if (!dispatch) throw new Error('useOfferDispatch se mora koristiti unutar <OfferProvider>.')
  return dispatch
}
