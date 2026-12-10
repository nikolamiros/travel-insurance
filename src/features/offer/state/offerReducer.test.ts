import { beforeEach, describe, expect, it } from 'vitest'
import {
  CHILD_AGE_BAND,
  FAMILY_LIMITS,
  MAX_DAYS,
  MAX_TRAVELERS,
  MULTI_ENTRY_DAY_OPTIONS,
} from '@/domain/pricing'
import { SCHEMA_VERSION, clearOffer, loadOffer, saveOffer } from './persistence'
import {
  LAST_STEP_INDEX,
  PHASE_COUNT,
  PHASE_OF_STEP,
  STEPS,
  phaseProgress,
  progressIndex,
} from './steps'
import {
  adultsOf,
  childrenOf,
  initialState,
  toRestorableOffer,
  offerReducer,
  type WizardState,
} from './offerReducer'

const reduce = (state: WizardState, ...actions: Parameters<typeof offerReducer>[1][]) =>
  actions.reduce(offerReducer, state)

describe('offerReducer', () => {
  it('ne ide ispod prvog ni iznad poslednjeg koraka', () => {
    const first = reduce(initialState(), { type: 'back' })
    expect(first.stepIndex).toBe(0)

    const last = reduce(initialState(), { type: 'goToStep', index: 99 })
    expect(last.stepIndex).toBe(LAST_STEP_INDEX)
  })

  it('pamti smer kretanja radi animacije prelaza', () => {
    const forward = reduce(initialState(), { type: 'next' })
    expect(forward.direction).toBe(1)
    expect(reduce(forward, { type: 'back' }).direction).toBe(-1)
  })

  it('promena koraka gasi prikaz grešaka', () => {
    const rejected = reduce(initialState(), { type: 'rejectStep' })
    expect(rejected.showErrors).toBe(true)
    expect(reduce(rejected, { type: 'next' }).showErrors).toBe(false)
  })

  it('ograničava broj dana na dozvoljeni opseg', () => {
    expect(reduce(initialState(), { type: 'setDays', days: 500 }).days).toBe(MAX_DAYS)
    expect(reduce(initialState(), { type: 'setDays', days: 0 }).days).toBe(1)
  })

  it('dozvoljava prazno polje za dane tokom kucanja', () => {
    expect(reduce(initialState(), { type: 'setDays', days: '' }).days).toBe('')
  })

  it('prelazak na više ulazaka bira najbliži veći paket dana', () => {
    // 7 dana nije ponuđena opcija za više ulazaka.
    const state = reduce(
      initialState(),
      { type: 'setDays', days: 7 },
      { type: 'setTripType', tripType: 'multi' },
    )
    expect(state.days).toBe(MULTI_ENTRY_DAY_OPTIONS[0])
    expect(MULTI_ENTRY_DAY_OPTIONS).toContain(state.days)
  })

  it('promena broja ulazaka ne bira trajanje umesto korisnika', () => {
    const state = reduce(initialState(), { type: 'setTripType', tripType: 'multi' })
    expect(state.days).toBe('')
  })

  it('prelazak na više ulazaka gasi slobodan unos dana', () => {
    const state = reduce(
      initialState(),
      { type: 'setDays', days: 45, custom: true },
      { type: 'setTripType', tripType: 'multi' },
    )
    expect(state.customDays).toBe(false)
    expect(state.days).toBe(50) // najbliži veći paket iznad 45
  })

  it('povratak na jedan ulazak ostavlja izabrano trajanje', () => {
    const state = reduce(
      initialState(),
      { type: 'setDays', days: 7 },
      { type: 'setTripType', tripType: 'multi' },
      { type: 'setTripType', tripType: 'single' },
    )
    expect(state.days).toBe(MULTI_ENTRY_DAY_OPTIONS[0])
  })

  it('dozvoljava trajanje do 365 dana za jedan ulazak', () => {
    expect(reduce(initialState(), { type: 'setDays', days: 365 }).days).toBe(365)
    expect(reduce(initialState(), { type: 'setDays', days: 400 }).days).toBe(MAX_DAYS)
  })

  it('individualni paket je uvek jedan odrasli putnik', () => {
    const state = initialState()
    expect(state.packageType).toBe('individual')
    expect(state.travelers).toHaveLength(1)
    expect(adultsOf(state.travelers)).toHaveLength(1)
    expect(childrenOf(state.travelers)).toHaveLength(0)
  })

  it('brojači porodične polise poštuju uslove osiguranja', () => {
    const state = reduce(
      initialState(),
      { type: 'setPackageType', packageType: 'family' },
      { type: 'setFamilyCount', role: 'adult', count: 99 },
      { type: 'setFamilyCount', role: 'child', count: 99 },
    )
    expect(adultsOf(state.travelers)).toHaveLength(FAMILY_LIMITS.adults.max)
    expect(childrenOf(state.travelers)).toHaveLength(FAMILY_LIMITS.children.max)
    // Dva roditelja + petoro dece.
    expect(state.travelers).toHaveLength(MAX_TRAVELERS)
  })

  it('ne spušta broj odraslih ispod najmanjeg dozvoljenog', () => {
    const state = reduce(
      initialState(),
      { type: 'setPackageType', packageType: 'family' },
      { type: 'setFamilyCount', role: 'adult', count: 0 },
    )
    expect(adultsOf(state.travelers)).toHaveLength(FAMILY_LIMITS.adults.min)
  })

  it('deci se starosna grupa ne bira — uvek je do 18 godina', () => {
    const state = reduce(
      initialState(),
      { type: 'setPackageType', packageType: 'family' },
      { type: 'setFamilyCount', role: 'child', count: 3 },
    )
    expect(childrenOf(state.travelers).every((c) => c.age === CHILD_AGE_BAND)).toBe(true)
  })

  it('smanjenje broja dece čuva godine preostalih odraslih', () => {
    const state = reduce(
      initialState(),
      { type: 'setPackageType', packageType: 'family' },
      { type: 'setFamilyCount', role: 'adult', count: 2 },
      { type: 'setFamilyCount', role: 'child', count: 4 },
    )
    const secondAdult = adultsOf(state.travelers)[1]
    const aged = reduce(
      state,
      { type: 'setTravelerAge', id: secondAdult?.id ?? '', age: '70-75' },
      { type: 'setFamilyCount', role: 'child', count: 1 },
    )
    expect(adultsOf(aged.travelers)[1]?.age).toBe('70-75')
    expect(childrenOf(aged.travelers)).toHaveLength(1)
  })

  it('povratak na individualni paket zadržava prvog odraslog i briše decu', () => {
    const state = reduce(
      initialState(),
      { type: 'setPackageType', packageType: 'family' },
      { type: 'setFamilyCount', role: 'child', count: 3 },
      { type: 'setPackageType', packageType: 'individual' },
    )
    expect(state.travelers).toHaveLength(1)
    expect(state.travelers[0]?.role).toBe('adult')
  })

  it('brojači ne rade van porodične polise', () => {
    const state = reduce(initialState(), { type: 'setFamilyCount', role: 'child', count: 3 })
    expect(state.travelers).toHaveLength(1)
  })

  it('svaka izmena gasi prikaz grešaka', () => {
    // Bez ovoga bi crveni okvir skakao na sledeće polje čim se prethodno popuni.
    const rejected = reduce(initialState(), { type: 'rejectStep' })
    expect(rejected.showErrors).toBe(true)

    const edited = reduce(rejected, { type: 'setZone', zone: 'usa' })
    expect(edited.showErrors).toBe(false)
  })

  it('restart vraća čisto stanje', () => {
    const dirty = reduce(
      initialState(),
      { type: 'next' },
      { type: 'setZone', zone: 'usa' },
      { type: 'setHolder', holder: { ...initialState().holder, name: 'Marko' } },
    )
    const fresh = reduce(dirty, { type: 'restart' })
    expect(fresh.stepIndex).toBe(0)
    // Čisto stanje znači „ništa nije izabrano", ne „vraćeno na podrazumevano".
    expect(fresh.zone).toBeNull()
    expect(fresh.destination).toBeNull()
    expect(fresh.holder.name).toBe('')
  })

  it('zemlja određuje zonu — korisnik je ne bira dvaput', () => {
    expect(reduce(initialState(), { type: 'setDestination', code: 'TR' })).toMatchObject({
      destination: 'TR',
      zone: 'world',
    })
    expect(reduce(initialState(), { type: 'setDestination', code: 'US' }).zone).toBe('usa')
  })

  it('nepoznata šifra zemlje ne menja izbor', () => {
    const chosen = reduce(initialState(), { type: 'setDestination', code: 'GR' })
    expect(reduce(chosen, { type: 'setDestination', code: 'XX' })).toMatchObject({
      destination: 'GR',
      zone: 'eu',
    })
  })

  it('zona izabrana za više zemalja briše zemlju koja više nije tačna', () => {
    const state = reduce(
      initialState(),
      { type: 'setDestination', code: 'TR' },
      { type: 'setZone', zone: 'eu' },
    )
    expect(state).toMatchObject({ destination: null, zone: 'eu' })
  })

  it('brisanje zemlje vraća i zonu na neizabrano', () => {
    const state = reduce(
      initialState(),
      { type: 'setDestination', code: 'IT' },
      { type: 'clearDestination' },
    )
    // Zona bez zemlje bi ostala kao tiha pretpostavka koju korisnik nije video.
    expect(state).toMatchObject({ destination: null, zone: null })
  })
})

describe('phaseProgress', () => {
  it('tekuća faza je popunjena do pola, ranije su pune', () => {
    expect(phaseProgress(0)).toEqual([50, 0, 0, 0])
    expect(phaseProgress(1)).toEqual([100, 50, 0, 0])
    expect(phaseProgress(2)).toEqual([100, 100, 50, 0])
  })

  it('faza na kojoj se korisnik nalazi nikad ne izgleda kao završena', () => {
    // Bez završnog ekrana — tamo je i poslednja faza gotova.
    for (let step = 0; step < LAST_STEP_INDEX; step++) {
      const bars = phaseProgress(step)
      const current = PHASE_OF_STEP[step] ?? 0
      expect(bars[current]).toBeLessThan(100)
      for (let earlier = 0; earlier < current; earlier++) {
        expect(bars[earlier]).toBe(100)
      }
    }
  })

  it('izdata polisa prikazuje sve faze kao završene', () => {
    /*
      „Plaćanje" deli fazu sa završnim ekranom, pa je posle uspešne naplate
      stajalo kao tekuće — sa brojem umesto kvačice i dopola popunjenom trakom,
      iako korisnik u tom trenutku već ima polisu.
    */
    expect(phaseProgress(LAST_STEP_INDEX)).toEqual(Array(PHASE_COUNT).fill(100))
    expect(progressIndex(LAST_STEP_INDEX)).toBe(PHASE_COUNT)
  })

  it('svaki korak pripada nekoj fazi', () => {
    expect(PHASE_OF_STEP).toHaveLength(STEPS.length)
  })
})

describe('trajno čuvanje', () => {
  beforeEach(() => {
    clearOffer()
  })

  it('ne čuva nijedan lični podatak', () => {
    const state = reduce(
      initialState(),
      { type: 'next' },
      {
        type: 'setHolder',
        holder: {
          ...initialState().holder,
          name: 'Marko',
          jmbg: '0101990710016',
          email: 'marko@mail.rs',
          street: 'Cara Dušana',
        },
      },
    )
    saveOffer(toRestorableOffer(state))

    const raw = localStorage.getItem('putno-osiguranje/ponuda') ?? ''
    expect(raw).not.toContain('Marko')
    expect(raw).not.toContain('0101990710016')
    expect(raw).not.toContain('marko@mail.rs')
    expect(raw).not.toContain('Cara Dušana')
  })

  it('vraća sačuvanu ponudu', () => {
    const state = reduce(initialState(), { type: 'next' }, { type: 'setZone', zone: 'usa' })
    saveOffer(toRestorableOffer(state))
    expect(loadOffer()?.zone).toBe('usa')
  })

  it('vraća i zemlju putovanja, ne samo zonu', () => {
    const state = reduce(initialState(), { type: 'next' }, { type: 'setDestination', code: 'EG' })
    saveOffer(toRestorableOffer(state))
    expect(loadOffer()).toMatchObject({ destination: 'EG', zone: 'world' })
  })

  it('ne čuva prvi korak ni završen tok', () => {
    saveOffer(toRestorableOffer(initialState()))
    expect(loadOffer()).toBeNull()

    saveOffer(toRestorableOffer(reduce(initialState(), { type: 'goToStep', index: LAST_STEP_INDEX })))
    expect(loadOffer()).toBeNull()
  })

  it('odbacuje izmenjen ili oštećen zapis', () => {
    localStorage.setItem(
      'putno-osiguranje/ponuda',
      JSON.stringify({ version: SCHEMA_VERSION, savedAt: new Date().toISOString(), offer: { zone: 'mars' } }),
    )
    expect(loadOffer()).toBeNull()
  })

  it('odbacuje inače ispravan zapis sa jednim pokvarenim poljem', () => {
    // Oštriji od očiglednog smeća: ovo je greška koju je ranije hvatalo
    // petnaest ručnih `if` provera, a sada mora da uhvati šema.
    const state = reduce(initialState(), { type: 'next' })
    for (const broken of [
      { travelers: [] },
      { travelers: [{ id: 't1', age: 'nepostojeća', role: 'adult' }] },
      { zone: 'mars' },
      { destination: 'XX', zone: 'eu' },
      // Zemlja i zona koje se ne slažu — ponuda bi se računala za pogrešnu zonu.
      { destination: 'TR', zone: 'eu' },
      { startDate: '12.08.2026.' },
      { stepIndex: 99 },
    ]) {
      localStorage.setItem(
        'putno-osiguranje/ponuda',
        JSON.stringify({
          version: SCHEMA_VERSION,
          savedAt: new Date().toISOString(),
          offer: { ...toRestorableOffer(state), ...broken },
        }),
      )
      expect(loadOffer()).toBeNull()
    }
  })

  it('odbacuje zapis stariji od nedelju dana', () => {
    const state = reduce(initialState(), { type: 'next' })
    const old = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
    localStorage.setItem(
      'putno-osiguranje/ponuda',
      JSON.stringify({ version: SCHEMA_VERSION, savedAt: old, offer: toRestorableOffer(state) }),
    )
    expect(loadOffer()).toBeNull()
  })
})
