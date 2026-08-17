import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  startOfDay,
} from 'date-fns'
import { srLatn } from 'date-fns/locale'
import { MULTI_ENTRY_MONTHS } from './pricing'
import type { TripType } from './types'

/** Lokal se drži na jednom mestu da bi ceo sistem formatirao isto. */
export const LOCALE = srLatn

/** Prvi ponuđeni datum polaska u prototipu je danas + 7 dana. */
export const DEFAULT_LEAD_DAYS = 7

export function today(): Date {
  return startOfDay(new Date())
}

export function defaultStartDate(): Date {
  return addDays(today(), DEFAULT_LEAD_DAYS)
}

export function toIso(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function fromIso(iso: string): Date | null {
  const parsed = parseISO(iso)
  return isValid(parsed) ? startOfDay(parsed) : null
}

/**
 * Broj dana od danas do zadatog datuma. Prošli datumi i neispravan unos daju 0.
 *
 * Koristi se za rok za otkaz putovanja: domen traži broj, a ne datum, da bi
 * tarifiranje ostalo čista funkcija ulaza.
 */
export function daysUntil(date: Date | null): number {
  if (!date) return 0
  return Math.max(0, differenceInCalendarDays(date, today()))
}

/**
 * Poslednji dan pokrića.
 *
 * Kod jednog ulaska to je datum polaska + broj dana. Kod više ulazaka polisa
 * važi 12 meseci — izabrani broj dana je ukupno vreme provedeno na putovanjima
 * unutar tog perioda, pa ne određuje kraj pokrića.
 */
export function coverageEnd(start: Date, days: number, tripType: TripType): Date {
  if (tripType === 'multi') return addMonths(start, MULTI_ENTRY_MONTHS)
  return addDays(start, Math.max(1, Math.trunc(days) || 1))
}

/** „09.08.2026." — kratak zapis koji prototip koristi u sažetku. */
export function formatShort(date: Date): string {
  return format(date, 'dd.MM.yyyy.', { locale: LOCALE })
}

/** „nedelja, 9. avgust 2026." — dugi zapis na dugmetu za izbor datuma. */
export function formatLong(date: Date): string {
  return format(date, 'EEEE, d. MMMM yyyy.', { locale: LOCALE })
}

export function formatRange(start: Date, end: Date): string {
  return `${formatShort(start)} – ${formatShort(end)}`
}
