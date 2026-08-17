import { describe, expect, it } from 'vitest'
import { detectBrand, formatCardNumber, formatExpiry, isLuhnValid } from './card'
import { validateCard } from './schemas/card'
import { searchCountries } from './countries'
import {
  hasValidJmbgDate,
  isValidJmbgChecksum,
  isValidPhone,
  nationalPhone,
  validateCancellation,
} from './validation'
import { validateHolder } from './schemas/holder'

describe('JMBG', () => {
  // Kontrolna cifra izračunata po zvaničnom mod-11 postupku.
  const valid = '0101990710016'

  it('prihvata JMBG sa ispravnom kontrolnom cifrom', () => {
    expect(isValidJmbgChecksum(valid)).toBe(true)
  })

  it('odbija JMBG kome je jedna cifra promenjena', () => {
    const broken = `${valid.slice(0, 5)}${(Number(valid[5]) + 1) % 10}${valid.slice(6)}`
    expect(isValidJmbgChecksum(broken)).toBe(false)
  })

  it('odbija nepostojeći datum rođenja', () => {
    expect(hasValidJmbgDate('3202990710012')).toBe(false) // 32. februar
    expect(hasValidJmbgDate(valid)).toBe(true)
  })

  it('traži tačan broj cifara koje nedostaju', () => {
    expect(validateHolder(holder({ jmbg: '01019' })).jmbg).toBe('Nedostaje još 8 cifara.')
    expect(validateHolder(holder({ jmbg: '010199071001' })).jmbg).toBe('Nedostaje još 1 cifra.')
  })
})

const holder = (over: Partial<Parameters<typeof validateHolder>[0]> = {}) => ({
  citizenship: 'domestic' as const,
  citizenshipCountry: '',
  name: 'Marko',
  surname: 'Petrović',
  email: 'marko@mail.rs',
  phone: '+381 64 123 4567',
  jmbg: '0101990710016',
  street: 'Bulevar oslobođenja',
  houseNumber: '24',
  city: 'Novi Sad',
  municipality: 'Novi Sad',
  postalCode: '21000',
  ...over,
})

describe('validateHolder', () => {
  it('ne prijavljuje grešku za ispravne podatke', () => {
    expect(validateHolder(holder())).toEqual({})
  })

  it('traži izbor ulice iz šifarnika i kućni broj', () => {
    expect(validateHolder(holder({ street: '' })).street).toBeDefined()
    expect(validateHolder(holder({ houseNumber: '' })).houseNumber).toBeDefined()
  })

  it('odbija neispravan e-mail', () => {
    expect(validateHolder(holder({ email: 'marko@mail' })).email).toBeDefined()
  })

  it('odbija prekratak broj telefona', () => {
    expect(validateHolder(holder({ phone: '+381 64' })).phone).toBeDefined()
  })
})

describe('državljanstvo', () => {
  /** Primer sa generali.rs: datum rođenja 07.06.1991. i šest nula. */
  const foreignJmbg = '0706991000000'

  it('strani zapis namerno ne prolazi kontrolnu cifru', () => {
    // Dokaz da provera mora da se grana, a ne da se olabavi za sve.
    expect(isValidJmbgChecksum(foreignJmbg)).toBe(false)
  })

  it('prihvata datum rođenja sa šest nula za stranog državljanina', () => {
    const errors = validateHolder(
      holder({ citizenship: 'foreign', citizenshipCountry: 'FR', jmbg: foreignJmbg }),
    )
    expect(errors.jmbg).toBeUndefined()
  })

  it('traži šest nula posle datuma rođenja', () => {
    const errors = validateHolder(
      holder({ citizenship: 'foreign', citizenshipCountry: 'FR', jmbg: '0101990710016' }),
    )
    expect(errors.jmbg).toBe('Posle datuma rođenja idu šest nula.')
  })

  it('kod dvojnog državljanstva traži pravi JMBG', () => {
    // Dvojno podrazumeva i srpsko, pa matični broj postoji.
    expect(
      validateHolder(holder({ citizenship: 'dual', citizenshipCountry: 'FR' })).jmbg,
    ).toBeUndefined()
    expect(
      validateHolder(holder({ citizenship: 'dual', citizenshipCountry: 'FR', jmbg: foreignJmbg }))
        .jmbg,
    ).toBeDefined()
  })

  it('traži državu kad državljanstvo nije srpsko', () => {
    expect(
      validateHolder(holder({ citizenship: 'foreign', jmbg: foreignJmbg })).citizenshipCountry,
    ).toBeDefined()
    expect(validateHolder(holder()).citizenshipCountry).toBeUndefined()
  })
})

describe('nacionalni broj telefona', () => {
  // Polje prikazuje „+381" kao nepromenljiv deo, pa svaki zapis istog broja —
  // iz imenika, sa sajta, otkucan — mora da se svede na isti niz cifara.
  it('skida pozivni broj u svim oblicima', () => {
    expect(nationalPhone('+381 64 123 4567')).toBe('641234567')
    expect(nationalPhone('0038164 123 4567')).toBe('641234567')
    expect(nationalPhone('381641234567')).toBe('641234567')
  })

  it('skida vodeću nulu iz mreže', () => {
    expect(nationalPhone('064 123 4567')).toBe('641234567')
  })

  it('seče preko devet cifara umesto da propusti predugačak broj', () => {
    expect(nationalPhone('64 123 4567 89')).toBe('641234567')
  })

  it('prihvata i osmocifreni broj', () => {
    expect(isValidPhone('63 123 456')).toBe(true)
    expect(isValidPhone('63 123 45')).toBe(false)
  })
})

describe('kartica', () => {
  it('prepoznaje izdavaoca', () => {
    expect(detectBrand('4111111111111111')).toBe('visa')
    expect(detectBrand('5500000000000004')).toBe('mastercard')
    expect(detectBrand('340000000000009')).toBe('amex')
    expect(detectBrand('9891000000000000')).toBe('dina')
  })

  it('proverava Luhn kontrolnu sumu', () => {
    expect(isLuhnValid('4111111111111111')).toBe(true)
    expect(isLuhnValid('4111111111111112')).toBe(false)
  })

  it('formatira broj po izdavaocu', () => {
    expect(formatCardNumber('4111111111111111')).toBe('4111 1111 1111 1111')
    expect(formatCardNumber('340000000000009')).toBe('3400 000000 00009')
  })

  it('formatira datum isteka', () => {
    expect(formatExpiry('1228')).toBe('12/28')
    expect(formatExpiry('1')).toBe('1')
  })

  it('kartica važi do poslednjeg dana meseca isteka', () => {
    const card = {
      number: '4111 1111 1111 1111',
      expiry: '06/26',
      cvv: '123',
      holderName: 'MARKO PETROVIC',
    }
    expect(validateCard(card, new Date(2026, 5, 30)).expiry).toBeUndefined()
    expect(validateCard(card, new Date(2026, 6, 1)).expiry).toBe('Kartica je istekla.')
  })

  it('Amex traži četvorocifreni CVV', () => {
    const amex = {
      number: '3400 000000 00009',
      expiry: '12/30',
      cvv: '123',
      holderName: 'MARKO PETROVIC',
    }
    expect(validateCard(amex).cvv).toBeDefined()
    expect(validateCard({ ...amex, cvv: '1234' }).cvv).toBeUndefined()
  })
})

describe('searchCountries', () => {
  it('pronalazi zemlju i bez dijakritika', () => {
    expect(searchCountries('nemacka')[0]?.code).toBe('DE')
    expect(searchCountries('spanija')[0]?.code).toBe('ES')
  })

  it('daje prednost poklapanju od početka imena', () => {
    expect(searchCountries('ind')[0]?.name).toBe('Indija')
  })

  it('pretražuje i po ISO kodu', () => {
    expect(searchCountries('jp')[0]?.code).toBe('JP')
  })

  it('ignoriše upit kraći od dva znaka', () => {
    expect(searchCountries('n')).toEqual([])
  })
})

describe('validateCancellation', () => {
  const complete = { agency: 'Kon Tiki', contract: 'UG-123', tripPrice: 90_000 }

  it('prolazi kada su svi podaci o aranžmanu uneti', () => {
    expect(validateCancellation(complete)).toEqual({})
  })

  it('traži agenciju, broj ugovora i cenu', () => {
    const errors = validateCancellation({ agency: '', contract: '  ', tripPrice: '' })
    expect(Object.keys(errors).sort()).toEqual(['agency', 'contract', 'tripPrice'])
  })

  it('odbija cenu putovanja koja nije pozitivna', () => {
    expect(validateCancellation({ ...complete, tripPrice: 0 }).tripPrice).toBeDefined()
  })
})
