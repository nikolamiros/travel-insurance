import { useEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import { visuallyHidden } from '@mui/utils'

import { formatAmount, money, type Money } from '@/domain/money'
import { prefersReducedMotion } from '@/shared/theme/motion'

/** Dovoljno dugo da se primeti da iznos „dolazi", dovoljno kratko da ne čeka. */
const COUNT_DURATION_MS = 700

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

/**
 * Broj koji klizi do cilja: od nule pri prvom prikazu, od prethodne vrednosti
 * pri svakoj promeni (Standard → Premium).
 */
function useCountUp(target: Money): Money {
  const [shown, setShown] = useState<Money>(() => (prefersReducedMotion() ? target : money(0)))
  const shownRef = useRef(shown)

  useEffect(() => {
    if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      shownRef.current = target
      setShown(target)
      return
    }
    const from = shownRef.current
    if (from === target) return

    let frame = 0
    /*
      Početak se meri vremenom prvog frejma, ne `performance.now()` pri
      zakazivanju: vreme frejma ume da bude malo ranije od trenutka poziva, pa
      bi napredak bio negativan i broj bi na trenutak pao ispod polazne vrednosti.
    */
    let start: number | null = null
    const tick = (now: number) => {
      start ??= now
      const progress = Math.min(1, Math.max(0, (now - start) / COUNT_DURATION_MS))
      const value = money(from + (target - from) * easeOutCubic(progress))
      shownRef.current = value
      setShown(value)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return shown
}

/**
 * Iznos koji se pri otkrivanju „odbroji" do cene — jedini animirani trenutak u
 * toku: tu korisnik dobija odgovor na pitanje zbog kog je došao.
 *
 * Čitač ekrana ne sme da čuje međuvrednosti, pa animirani broj nosi
 * `aria-hidden`, a konačan iznos stoji odmah u skrivenom tekstu. Ko je u
 * sistemu isključio animacije, vidi konačan iznos bez klizanja.
 */
export function AnimatedAmount({ value }: { value: Money }) {
  const shown = useCountUp(value)
  return (
    <>
      <Box component="span" aria-hidden>
        {formatAmount(shown)}
      </Box>
      <Box component="span" sx={visuallyHidden}>
        {formatAmount(value)}
      </Box>
    </>
  )
}
