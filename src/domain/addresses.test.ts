import { describe, expect, it } from 'vitest'

import { STREETS, cities, municipalitiesOf, postalCodeOf, streetsOf } from './addresses'
import { formatAddress } from './schemas/holder'
import { nextAddress, type AddressSelection } from './addresses'

describe('kaskada PTT šifarnika', () => {
  it('gradovi su jedinstveni i sortirani', () => {
    const list = cities()
    expect(new Set(list).size).toBe(list.length)
    expect(list).toEqual([...list].sort((a, b) => a.localeCompare(b, 'sr')))
  })

  it('opštine se sužavaju na izabrani grad', () => {
    expect(municipalitiesOf('Novi Sad')).toEqual(['Novi Sad', 'Petrovaradin'])
    expect(municipalitiesOf('Beograd')).toContain('Zvezdara')
    expect(municipalitiesOf('Beograd')).not.toContain('Petrovaradin')
  })

  it('gradovi sa jednom opštinom postoje — zbog njih se korak preskače', () => {
    expect(municipalitiesOf('Kragujevac')).toHaveLength(1)
    expect(municipalitiesOf('Subotica')).toHaveLength(1)
  })

  it('ulice se sužavaju na izabranu opštinu', () => {
    expect(streetsOf('Beograd', 'Savski venac')).toEqual(['Kneza Miloša', 'Nemanjina'])
    expect(streetsOf('Beograd', 'Zvezdara')).not.toContain('Nemanjina')
  })

  it('nepostojeća kombinacija ne vraća ništa umesto da baci grešku', () => {
    expect(municipalitiesOf('Atlantida')).toEqual([])
    expect(streetsOf('Beograd', 'Petrovaradin')).toEqual([])
  })

  it('poštanski broj stiže uz ulicu', () => {
    expect(postalCodeOf('Novi Sad', 'Petrovaradin', 'Cara Dušana')).toBe('21131')
    expect(postalCodeOf('Novi Sad', 'Novi Sad', 'Cara Dušana')).toBe('')
  })

  it('svaki zapis u šifarniku je potpun', () => {
    for (const entry of STREETS) {
      expect(entry.city).not.toBe('')
      expect(entry.municipality).not.toBe('')
      expect(entry.street).not.toBe('')
      expect(entry.postalCode).toMatch(/^\d{5}$/)
    }
  })
})

describe('formatAddress', () => {
  it('sastavlja adresu za polisu', () => {
    expect(
      formatAddress({
        street: 'Bulevar oslobođenja',
        houseNumber: '24',
        city: 'Novi Sad',
        postalCode: '21000',
      }),
    ).toBe('Bulevar oslobođenja 24, 21000 Novi Sad')
  })

  it('bez izabrane ulice vraća prazan tekst', () => {
    expect(formatAddress({ street: '', houseNumber: '', city: '', postalCode: '' })).toBe('')
  })
})

describe('kaskada adrese', () => {
  const EMPTY: AddressSelection = {
    city: '',
    municipality: '',
    street: '',
    houseNumber: '',
    postalCode: '',
  }
  const pick = (start: AddressSelection, ...steps: [Parameters<typeof nextAddress>[1], string][]) =>
    steps.reduce((acc, [field, value]) => nextAddress(acc, field, value), start)

  it('izbor grada poništava opštinu i ulicu iz prethodnog izbora', () => {
    const chosen = pick(
      EMPTY,
      ['city', 'Beograd'],
      ['municipality', 'Zvezdara'],
      ['street', 'Vojislava Ilića'],
    )
    expect(chosen.postalCode).toBe('11120')

    // Bez poništavanja bi ostala beogradska ulica u Nišu — sva polja popunjena,
    // validacija prolazi, a adresa ne postoji.
    const switched = nextAddress(chosen, 'city', 'Niš')
    expect(switched.municipality).toBe('')
    expect(switched.street).toBe('')
    expect(switched.postalCode).toBe('')
  })

  it('grad sa jednom opštinom je popunjava sam', () => {
    expect(nextAddress(EMPTY, 'city', 'Kragujevac').municipality).toBe('Kragujevac')
  })

  it('kućni broj ne dira kaskadu', () => {
    const state = pick(EMPTY, ['city', 'Subotica'], ['street', 'Korzo'], ['houseNumber', '12'])
    expect(state.street).toBe('Korzo')
    expect(state.houseNumber).toBe('12')
  })

  it('promena opštine poništava ulicu, ali ne i grad', () => {
    const state = pick(
      EMPTY,
      ['city', 'Beograd'],
      ['municipality', 'Stari grad'],
      ['street', 'Skadarska'],
      ['municipality', 'Novi Beograd'],
    )
    expect(state.city).toBe('Beograd')
    expect(state.street).toBe('')
  })
})
