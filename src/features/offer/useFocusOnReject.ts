import { useEffect } from 'react'
import { useOffer } from './state/OfferProvider'

/**
 * Odvodi korisnika do polja zbog kog korak nije prošao.
 *
 * Podrhtavanje dugmeta kaže da se nešto nije desilo, ali ne i šta — a na
 * telefonu je dugme u lepljivom podnožju, pa problem može biti sasvim van
 * ekrana. Poruka uz polje tada ne pomaže jer se ne vidi.
 *
 * Namerno nije „toast": obaveštenje koje se samo skloni ne može da nosi grešku
 * koja blokira, a stiglo bi i daleko od kontrole koja je izaziva.
 *
 * @param selector CSS izbor elementa do kog treba otići (`#field-zone`,
 *   `[data-field="city"]`), ili `null` kad je sve u redu.
 */
export function useFocusOnReject(selector: string | null): void {
  const { state } = useOffer()
  const { showErrors, rejectedAttempts } = state

  useEffect(() => {
    if (!showErrors || !selector) return
    const field = document.querySelector<HTMLElement>(selector)
    field?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    focusTargetIn(field)?.focus({ preventScroll: true })
  }, [showErrors, rejectedAttempts, selector])
}

/**
 * Kontrola koju treba fokusirati unutar sekcije, po redu prvenstva.
 *
 * Nije `querySelector('input')`: MUI za padajuću listu renderuje **skriveni**
 * `input` (`aria-hidden="true"`, `tabindex="-1"`) uz vidljivi
 * `div[role=combobox]`. Fokusiranje tog skrivenog polja Chrome prijavljuje kao
 * grešku — „Blocked aria-hidden on an element because its descendant retained
 * focus" — jer korisnik čitača ekrana dobija fokus na nešto što mu je sakriveno.
 *
 * Kod trajanja osiguranja nema nijednog `input`-a (preklopna dugmad), pa se bez
 * ovog reda prvenstva fokus nije ni pomerao.
 *
 * Redosled je po prvenstvu, ne po mestu u dokumentu: `input` prvi da bi kod zone
 * pobedila prva radio kartica, a ne dugme za pretragu zemalja iznad nje.
 */
function focusTargetIn(field: HTMLElement | null): HTMLElement | null {
  if (!field) return null

  const byPreference = [
    'input:not([aria-hidden="true"]):not([type="hidden"])',
    '[role="combobox"]',
    'button:not([tabindex="-1"])',
  ]
  for (const selector of byPreference) {
    // I sam element, ne samo potomci — kod tekstualnog polja marker stoji na
    // korenu, ali kod nekih kontrola pogodimo direktno unos.
    if (field.matches(selector)) return field
    const found = field.querySelector<HTMLElement>(selector)
    if (found) return found
  }
  return null
}
