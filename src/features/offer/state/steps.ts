export const STEPS = ['basics', 'cover', 'details', 'pay', 'done'] as const

export type StepId = (typeof STEPS)[number]

/**
 * Četiri koraka, isto kao na pravom sajtu — jedan ekran po koraku.
 *
 * Unutar koraka se pitanja grupišu naslovima sekcija („Kada putuješ?", „Gde
 * putuješ?", „Ko putuje?"), pa ekran ostaje pregledan i bez dodatnih klikova.
 * Završni ekran deli poslednju fazu sa plaćanjem, jer se traka tada više ne
 * pomera.
 */
export const PHASE_OF_STEP: readonly number[] = [0, 1, 2, 3, 3]

export const PHASE_COUNT = 4

export const LAST_STEP_INDEX = STEPS.length - 1

export function stepAt(index: number): StepId {
  return STEPS[Math.min(Math.max(index, 0), LAST_STEP_INDEX)] ?? 'basics'
}

/** Faza kojoj korak pripada. */
export function phaseOf(stepIndex: number): number {
  return PHASE_OF_STEP[stepIndex] ?? 0
}

/**
 * Dokle je napredak stigao — za razliku od `phaseOf`, na završnom ekranu vraća
 * `PHASE_COUNT`, dakle jedno mesto **iza** poslednje faze.
 *
 * Bez te razlike je izdata polisa izgledala kao posao u toku: „Plaćanje" je
 * delilo fazu sa završnim ekranom, pa je i posle uspešne naplate stajalo kao
 * tekuće — sa brojem umesto kvačice i dopola popunjenom trakom.
 */
export function progressIndex(stepIndex: number): number {
  return stepIndex >= LAST_STEP_INDEX ? PHASE_COUNT : phaseOf(stepIndex)
}

/** Popunjenost trake za svaku od četiri faze, u procentima. */
export function phaseProgress(stepIndex: number): number[] {
  const current = progressIndex(stepIndex)
  return Array.from({ length: PHASE_COUNT }, (_, phase) => {
    if (current > phase) return 100
    if (current < phase) return 0

    const stepsInPhase = PHASE_OF_STEP.reduce<number[]>(
      (acc, p, i) => (p === phase ? [...acc, i] : acc),
      [],
    )
    // Pola koraka, ne ceo: ekran na kome se korisnik nalazi još nije završen, pa
    // tekuća faza ne sme da izgleda isto kao završena.
    const positionInPhase = stepsInPhase.indexOf(stepIndex) + 1
    return Math.round(((positionInPhase - 0.5) / stepsInPhase.length) * 100)
  })
}
