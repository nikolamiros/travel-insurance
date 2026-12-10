/**
 * Korisnik je u sistemu tražio manje pokreta. CSS to poštuje globalno (tema),
 * a ovo je isto pitanje za pokret koji pokreće kod — brojanje iznosa, pomeranje
 * strane.
 */
export function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
