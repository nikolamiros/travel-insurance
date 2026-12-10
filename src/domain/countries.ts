import { fold } from './text'
import type { Country, Zone } from './types'

/**
 * Zamena za produkcioni šifarnik država — ključ je ISO alpha-2 kod.
 * U produkciji se puni sa servisa; oblik podatka ostaje isti.
 */
export const COUNTRIES: readonly Country[] = [
  { code: 'DE', name: 'Nemačka', zone: 'eu' },
  { code: 'AT', name: 'Austrija', zone: 'eu' },
  { code: 'IT', name: 'Italija', zone: 'eu' },
  { code: 'GR', name: 'Grčka', zone: 'eu' },
  { code: 'HR', name: 'Hrvatska', zone: 'eu' },
  { code: 'ME', name: 'Crna Gora', zone: 'eu' },
  { code: 'BA', name: 'Bosna i Hercegovina', zone: 'eu' },
  { code: 'SI', name: 'Slovenija', zone: 'eu' },
  { code: 'HU', name: 'Mađarska', zone: 'eu' },
  { code: 'FR', name: 'Francuska', zone: 'eu' },
  { code: 'ES', name: 'Španija', zone: 'eu' },
  { code: 'PT', name: 'Portugalija', zone: 'eu' },
  { code: 'NL', name: 'Holandija', zone: 'eu' },
  { code: 'BE', name: 'Belgija', zone: 'eu' },
  { code: 'CZ', name: 'Češka', zone: 'eu' },
  { code: 'PL', name: 'Poljska', zone: 'eu' },
  { code: 'SK', name: 'Slovačka', zone: 'eu' },
  { code: 'RO', name: 'Rumunija', zone: 'eu' },
  { code: 'BG', name: 'Bugarska', zone: 'eu' },
  { code: 'MK', name: 'Severna Makedonija', zone: 'eu' },
  { code: 'AL', name: 'Albanija', zone: 'eu' },
  { code: 'CH', name: 'Švajcarska', zone: 'eu' },
  { code: 'NO', name: 'Norveška', zone: 'eu' },
  { code: 'SE', name: 'Švedska', zone: 'eu' },
  { code: 'DK', name: 'Danska', zone: 'eu' },
  { code: 'FI', name: 'Finska', zone: 'eu' },
  { code: 'IE', name: 'Irska', zone: 'eu' },
  { code: 'GB', name: 'Velika Britanija', zone: 'eu' },
  { code: 'CY', name: 'Kipar', zone: 'eu' },
  { code: 'MT', name: 'Malta', zone: 'eu' },
  { code: 'TR', name: 'Turska', zone: 'world' },
  { code: 'EG', name: 'Egipat', zone: 'world' },
  { code: 'TN', name: 'Tunis', zone: 'world' },
  { code: 'MA', name: 'Maroko', zone: 'world' },
  { code: 'AE', name: 'Ujedinjeni Arapski Emirati', zone: 'world' },
  { code: 'QA', name: 'Katar', zone: 'world' },
  { code: 'IL', name: 'Izrael', zone: 'world' },
  { code: 'TH', name: 'Tajland', zone: 'world' },
  { code: 'ID', name: 'Indonezija', zone: 'world' },
  { code: 'VN', name: 'Vijetnam', zone: 'world' },
  { code: 'CN', name: 'Kina', zone: 'world' },
  { code: 'IN', name: 'Indija', zone: 'world' },
  { code: 'KR', name: 'Južna Koreja', zone: 'world' },
  { code: 'SG', name: 'Singapur', zone: 'world' },
  { code: 'AU', name: 'Australija', zone: 'world' },
  { code: 'ZA', name: 'Južnoafrička Republika', zone: 'world' },
  { code: 'BR', name: 'Brazil', zone: 'world' },
  { code: 'AR', name: 'Argentina', zone: 'world' },
  { code: 'MX', name: 'Meksiko', zone: 'world' },
  { code: 'CU', name: 'Kuba', zone: 'world' },
  { code: 'DO', name: 'Dominikanska Republika', zone: 'world' },
  { code: 'RU', name: 'Rusija', zone: 'world' },
  { code: 'US', name: 'Sjedinjene Američke Države', zone: 'usa' },
  { code: 'CA', name: 'Kanada', zone: 'usa' },
  { code: 'JP', name: 'Japan', zone: 'usa' },
]

/** Šifre iz šifarnika — za proveru sačuvane ponude. */
export const COUNTRY_CODES: readonly string[] = COUNTRIES.map((country) => country.code)

export function countryByCode(code: string): Country | undefined {
  return COUNTRIES.find((country) => country.code === code)
}

/**
 * Brz izbor ispod polja: odredišta koja se iz Srbije najčešće biraju leti i za
 * praznike. Spisak je pretpostavka dok ne stignu podaci o prodaji — tada ga
 * određuje servis, ne kod.
 */
export const POPULAR_COUNTRY_CODES: readonly string[] = ['GR', 'ME', 'TR', 'IT', 'EG', 'AT']

export const ZONE_NAMES: Record<Zone, string> = {
  eu: 'Evropa',
  world: 'Svet',
  usa: 'Svet + SAD',
}

export const ZONE_SHORT: Record<Zone, string> = {
  eu: 'EU',
  world: 'SV',
  usa: 'SAD',
}

export const ZONE_DESCRIPTIONS: Record<Zone, string> = {
  eu: 'Šengen, EU i Zapadni Balkan',
  world: 'Sve zemlje osim SAD, Kanade i Japana',
  usa: 'Uključuje SAD, Kanadu i Japan',
}

/**
 * Zemlje za upit, najbolji pogodak prvi: tačan ISO kod, pa ime koje počinje
 * upitom, pa ime koje ga sadrži — bez obzira na kvačice. Prazan upit vraća ceo
 * šifarnik po azbučnom redu, jer je to spisak koji polje nudi pre kucanja.
 */
export function findCountries(query: string): Country[] {
  const q = fold(query.trim())
  if (q === '') return [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name, 'sr'))

  const scored = COUNTRIES.map((country) => {
    const name = fold(country.name)
    if (country.code.toLowerCase() === q) return { country, score: 0 }
    if (name.startsWith(q)) return { country, score: 1 }
    if (name.includes(q)) return { country, score: 2 }
    return null
  }).filter((x): x is { country: Country; score: number } => x !== null)

  return scored
    .sort((a, b) => a.score - b.score || a.country.name.localeCompare(b.country.name, 'sr'))
    .map((x) => x.country)
}

/** Kratka lista predloga: upit kraći od dva znaka još ne govori ništa. */
export function searchCountries(query: string, limit = 6): Country[] {
  if (fold(query.trim()).length < 2) return []
  return findCountries(query).slice(0, limit)
}
