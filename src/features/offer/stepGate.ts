import { useEffect, type RefObject } from 'react'

/**
 * Provera koju ekran sam obavlja pre prelaska na sledeći korak.
 * Vraća `true` ako se sme dalje.
 */
export type StepGate = () => Promise<boolean>

export type StepGateRef = RefObject<StepGate | null>

/**
 * Kapija koraka — način da ekran javi čarobnjaku kako se proverava.
 *
 * Većina koraka se proverava iz `WizardState`, pa `useWizardNavigation` sam vidi
 * sve što mu treba. Korak sa podacima ugovarača je izuzetak: njegovo stanje živi
 * u React Hook Form-u, gde čarobnjak nema šta da pročita. Zato taj ekran
 * registruje svoju proveru, a `goNext` je pozove.
 *
 * Namerno je `ref`, a ne kontekst sa stanjem: registracija ne sme da izazove
 * ponovno iscrtavanje čarobnjaka — inače bi svaki ulazak u korak vrteo krug
 * „render → registracija → render".
 */
export function useStepGate(ref: StepGateRef, gate: StepGate): void {
  useEffect(() => {
    ref.current = gate
    // Čišćenje je obavezno: bez njega bi sledeći korak nasledio tuđu proveru.
    return () => {
      ref.current = null
    }
  }, [ref, gate])
}
