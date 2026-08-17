/**
 * PTT šifarnik adresa.
 *
 * Servis ga izlaže kaskadno — grad, pa opštine tog grada, pa ulice te opštine.
 * Ovde je to jedna ravna tabela iz koje se kaskada izvodi: kad stigne pravi
 * servis, tri funkcije ispod postaju tri poziva, a UI se ne dira.
 *
 * TODO: zameniti pozivima servisa. Ceo šifarnik (~90.000 zapisa) ne sme u
 * `bundle` — ovaj uzorak postoji da tok može da se isproba.
 */
export interface StreetEntry {
  readonly street: string
  readonly city: string
  readonly municipality: string
  readonly postalCode: string
}

/**
 * Uzorak namerno pokriva oba slučaja: gradove sa više opština (Beograd, Novi
 * Sad) i gradove sa jednom (Kragujevac, Subotica). Zbog toga drugog korak sa
 * opštinom može da se preskoči — vidi `municipalitiesOf`.
 */
export const STREETS: readonly StreetEntry[] = [
  // — Beograd: više opština —
  { city: 'Beograd', municipality: 'Stari grad', street: 'Knez Mihailova', postalCode: '11000' },
  { city: 'Beograd', municipality: 'Stari grad', street: 'Skadarska', postalCode: '11000' },
  { city: 'Beograd', municipality: 'Savski venac', street: 'Nemanjina', postalCode: '11000' },
  { city: 'Beograd', municipality: 'Savski venac', street: 'Kneza Miloša', postalCode: '11000' },
  { city: 'Beograd', municipality: 'Zvezdara', street: 'Bulevar kralja Aleksandra', postalCode: '11120' },
  { city: 'Beograd', municipality: 'Zvezdara', street: 'Vojislava Ilića', postalCode: '11120' },
  { city: 'Beograd', municipality: 'Voždovac', street: 'Milana Jovanovića', postalCode: '11010' },
  { city: 'Beograd', municipality: 'Novi Beograd', street: 'Bulevar Mihajla Pupina', postalCode: '11070' },
  { city: 'Beograd', municipality: 'Novi Beograd', street: 'Jurija Gagarina', postalCode: '11070' },

  // — Novi Sad: dve opštine —
  { city: 'Novi Sad', municipality: 'Novi Sad', street: 'Bulevar oslobođenja', postalCode: '21000' },
  { city: 'Novi Sad', municipality: 'Novi Sad', street: 'Zmaj Jovina', postalCode: '21000' },
  { city: 'Novi Sad', municipality: 'Petrovaradin', street: 'Cara Dušana', postalCode: '21131' },

  // — Niš: dve opštine —
  { city: 'Niš', municipality: 'Medijana', street: 'Obrenovićeva', postalCode: '18000' },
  { city: 'Niš', municipality: 'Palilula', street: 'Vožda Karađorđa', postalCode: '18000' },

  // — Gradovi sa jednom opštinom: korak se preskače —
  { city: 'Kragujevac', municipality: 'Kragujevac', street: 'Kralja Petra I', postalCode: '34000' },
  { city: 'Kragujevac', municipality: 'Kragujevac', street: 'Svetozara Markovića', postalCode: '34000' },
  { city: 'Subotica', municipality: 'Subotica', street: 'Korzo', postalCode: '24000' },
  { city: 'Subotica', municipality: 'Subotica', street: 'Matije Korvina', postalCode: '24000' },
  { city: 'Čačak', municipality: 'Čačak', street: 'Njegoševa', postalCode: '32000' },
]

const byName = (a: string, b: string) => a.localeCompare(b, 'sr')

const unique = (values: readonly string[]) => [...new Set(values)].sort(byName)

/** Prvi korak kaskade. */
export function cities(): string[] {
  return unique(STREETS.map((entry) => entry.city))
}

/**
 * Drugi korak kaskade.
 *
 * Kada grad ima **jednu** opštinu, korak nema šta da pita — pozivalac je tada
 * postavlja sam i ne prikazuje polje. Većina gradova u Srbiji je takva.
 */
export function municipalitiesOf(city: string): string[] {
  return unique(STREETS.filter((entry) => entry.city === city).map((entry) => entry.municipality))
}

/** Treći korak kaskade. */
export function streetsOf(city: string, municipality: string): string[] {
  return unique(
    STREETS.filter((entry) => entry.city === city && entry.municipality === municipality).map(
      (entry) => entry.street,
    ),
  )
}

/** Poštanski broj stiže uz ulicu — korisnik ga nikad ne kuca. */
export function postalCodeOf(city: string, municipality: string, street: string): string {
  return (
    STREETS.find(
      (entry) =>
        entry.city === city && entry.municipality === municipality && entry.street === street,
    )?.postalCode ?? ''
  )
}

/** Kaskada adrese: grad → opština → ulica → broj. */
export type AddressField = 'city' | 'municipality' | 'street' | 'houseNumber'

export interface AddressSelection {
  readonly city: string
  readonly municipality: string
  readonly street: string
  readonly houseNumber: string
  readonly postalCode: string
}

/**
 * Sledeće stanje adrese posle izbora u jednom polju.
 *
 * ⚠️ **Izbor uzvodnog polja poništava nizvodna.** Bez toga ostaje ulica iz
 * prethodnog grada: sva polja su popunjena, validacija prolazi, a adresa ne
 * postoji. To je najgora vrsta greške jer izgleda ispravno.
 *
 * Grad sa jednom opštinom je popunjava sam — većina gradova u Srbiji ima jednu,
 * pa bi to inače bilo lažno pitanje sa jednim odgovorom.
 *
 * Poštanski broj se nikad ne kuca — stiže uz izabranu ulicu.
 */
export function nextAddress(
  current: AddressSelection,
  field: AddressField,
  value: string,
): AddressSelection {
  if (field === 'houseNumber') return { ...current, houseNumber: value }

  if (field === 'street') {
    return {
      ...current,
      street: value,
      postalCode: postalCodeOf(current.city, current.municipality, value),
    }
  }

  if (field === 'municipality') {
    return { ...current, municipality: value, street: '', postalCode: '' }
  }

  const only = municipalitiesOf(value)
  return {
    ...current,
    city: value,
    municipality: only.length === 1 ? (only[0] ?? '') : '',
    street: '',
    postalCode: '',
  }
}
