import { z } from 'zod'

/**
 * Zod provera za union koji je već nabrojan u `domain/types`.
 *
 * `z.enum()` traži literale ispisane na licu mesta, a spiskovi tipa `ZONES` i
 * `AGE_BANDS` su tamo `readonly Zone[]` — jedan izvor istine za ceo projekat.
 * Prepisivanje tih vrednosti u šemu značilo bi da sutra neko doda zonu, a šema
 * je i dalje odbija; greška bi se videla tek kao „sačuvana ponuda se ne vraća".
 *
 * Zato se lista proverava u vreme izvršavanja, a tip stiže iz generika — pa
 * `z.infer` i dalje daje `Zone`, a ne `string`.
 *
 * @example
 * zone: oneOf(ZONES)          // → Zone
 * age: oneOf(AGE_BANDS)       // → AgeBand
 */
export function oneOf<T extends string>(values: readonly T[]) {
  return z.custom<T>((value) => typeof value === 'string' && values.includes(value as T))
}
