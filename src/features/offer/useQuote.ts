import { useCallback, useRef, useState } from 'react'

/**
 * Traženje premije od servisa za tarifiranje.
 *
 * ────────────────────────────────────────────────────────────────────────
 *  OVDE ULAZI PRAVI POZIV
 *
 *  U pravoj aplikaciji „Izračunajte premiju" šalje podatke sa prvog koraka
 *  servisu, koji vraća premiju. Ovde se to samo **odglumi kašnjenjem**, da bi
 *  demo prikazao stvarni tok umesto trenutnog prelaza.
 *
 *  Kad dođe pravi poziv, menja se telo `request()` i ništa iznad njega:
 *  čarobnjak zna samo `status` i „da li smem dalje".
 *
 *  Odgovor tada donosi cenu za **obe varijante** (Standard i Premium), pa se
 *  korak pokrića iscrtava iz njega umesto iz lokalnog tarifnika.
 * ────────────────────────────────────────────────────────────────────────
 */

/**
 * Koliko traje odglumljeni poziv — red veličine pravog servisa.
 *
 * U testovima je nula: petnaestak provera prolazi kroz prvi korak, pa bi pravo
 * kašnjenje dodalo ~13 sekundi na svako pokretanje. Sam tok ostaje isti —
 * odgovor i dalje stiže asinhrono, pa se čekanje mora napisati i u testu.
 */
const MOCK_LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 900

export type QuoteStatus = 'idle' | 'loading'

export interface Quote {
  readonly status: QuoteStatus
  /** Vraća `true` kad je premija stigla i sme se na sledeći korak. */
  readonly request: () => Promise<boolean>
}

export function useQuote(): Quote {
  const [status, setStatus] = useState<QuoteStatus>('idle')
  /*
    Zahtev u toku se pamti u `ref`-u, ne u stanju: dvostruki klik na dugme mora
    da dobije **isti** zahtev, a ne drugi poziv servisa. Sa `useState` bi drugi
    klik stigao pre nego što se prvi render desi i poziv bi otišao dvaput.
  */
  const pending = useRef<Promise<boolean> | null>(null)

  const request = useCallback(async () => {
    if (pending.current) return pending.current

    setStatus('loading')
    pending.current = new Promise<boolean>((resolve) => {
      window.setTimeout(() => resolve(true), MOCK_LATENCY_MS)
    })

    try {
      return await pending.current
    } finally {
      pending.current = null
      setStatus('idle')
    }
  }, [])

  return { status, request }
}
