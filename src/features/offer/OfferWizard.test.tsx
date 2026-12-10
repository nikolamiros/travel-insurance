import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '@/App'
import { MAX_DAYS, MULTI_ENTRY_DAY_OPTIONS, MULTI_ENTRY_MONTHS, TARIFF } from '@/domain/pricing'
import { TRIP_PURPOSES } from '@/domain/types'
import { messages } from '@/shared/i18n/messages'
import { addDays } from 'date-fns'
import { today, toIso } from '@/domain/dates'
import { streetsOf } from '@/domain/addresses'
import { ZONE_NAMES, countryByCode } from '@/domain/countries'
import { clearOffer, saveOffer } from './state/persistence'
import { initialState, offerReducer, toRestorableOffer } from './state/offerReducer'
import { STEPS } from './state/steps'

/** Oznake se čitaju iz `messages` — preimenovanje teksta ne sme da obori test. */
const t = messages.dates

/**
 * Provere se drže onoga što korisnik vidi i što čitač ekrana čuje.
 * Prototip je ova mesta rešavao `<button>` elementima bez uloga, pa su baš
 * ona najsklonija da tiho regresiraju.
 */

const setup = () => {
  clearOffer()
  return { user: userEvent.setup(), ...render(<App />) }
}

/** Ime iz šifarnika, ne iz testa — preimenovanje zemlje ne sme da obori test. */
const countryName = (code: string) => countryByCode(code)?.name ?? code

/** Brz izbor zemlje ispod polja, kao što bi ga većina korisnika i napravila. */
const pickPopular = async (user: ReturnType<typeof userEvent.setup>, code: string) =>
  user.click(
    within(screen.getByRole('group', { name: t.popularLabel })).getByRole('button', {
      name: countryName(code),
    }),
  )

/** Zone su sklonjene iza dugmeta — biraju se samo za put kroz više zemalja. */
const openZones = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: t.multiCountryOpen }))
  return screen.getByRole('radiogroup', { name: t.zoneLabel })
}

/** Izbor iz padajuće liste — otvori, pa klikni stavku po tekstu. */
const pickFromList = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  option: string,
) => {
  await user.click(screen.getByRole('combobox', { name: label }))
  await user.click(within(await screen.findByRole('listbox')).getByRole('option', { name: option }))
}

/** Datum polaska i trajanje — prvi deo koraka, bez kog cena ne postoji. */
const fillDates = async (user: ReturnType<typeof userEvent.setup>) => {
  // Klik po polju otvara kalendar; `fillBasics` se poziva jednom po prolasku
  // kroz korak, pa ponovni izbor datuma ne smeta.
  await user.click(screen.getByRole('textbox', { name: t.startLabel }))
  const dialog = await screen.findByRole('dialog')
  const days = within(dialog)
    .getAllByRole('gridcell')
    .filter((day) => day.getAttribute('aria-disabled') !== 'true' && !day.hasAttribute('disabled'))
  // Poslednji ponuđeni dan — dovoljno unapred da rokovi ne smetaju.
  await user.click(days[days.length - 1] as HTMLElement)

  await user.click(
    within(screen.getByRole('group', { name: t.durationLabel })).getByRole('button', {
      name: t.dayOption(7),
    }),
  )
}

/**
 * Popunjava ono što prvi korak namerno **ne** pretpostavlja — datum, odredište i
 * svrhu. Pogrešna pretpostavka se kod ta tri polja ne vidi na ekranu nego tek
 * pri šteti, pa ih korisnik mora izabrati; test radi isto.
 */
const fillBasics = async (user: ReturnType<typeof userEvent.setup>) => {
  await fillDates(user)

  // Brz izbor se sklanja kad je zemlja već izabrana (povratak na korak).
  if (screen.queryByRole('group', { name: t.popularLabel })) await pickPopular(user, 'GR')

  // Bez provere „da li je prazno": prazan MUI `Select` renderuje zero-width
  // space, koji `trim()` ne uklanja, pa svaka takva provera laže.
  await pickFromList(user, t.purposeLabel, t.purposes.tourist)
}

/**
 * Klik na glavnu akciju koraka. Natpis se menja po koraku („Izračunajte
 * premiju" na prvom, „Nastavite…" dalje), pa se hvata po svim oblicima.
 *
 * Usput popunjava ono što koraci namerno ne pretpostavljaju — polja prvog
 * koraka i nivo pokrića; bez toga čarobnjak s pravom ne pušta dalje.
 */
const clickNext = async (user: ReturnType<typeof userEvent.setup>, times = 1) => {
  for (let i = 0; i < times; i++) {
    if (screen.queryByRole('combobox', { name: t.countryLabel })) await fillBasics(user)

    // Usidreno: opis Premium kartice sadrži „Sve iz Standarda".
    const plan = screen.queryByRole('radio', { name: /^Standard/ })
    if (plan && !(plan as HTMLInputElement).checked) await user.click(plan)

    const buttons = screen.getAllByRole('button', { name: /Izračunaj|Nastavi|Plati|Generiši/ })
    const onBasics = buttons.some((button) => /Izračunaj/.test(button.textContent ?? ''))
    await user.click(buttons[buttons.length - 1] as HTMLElement)

    // Prvi korak čeka odgovor servisa za premiju — prelaz nije trenutan.
    if (onBasics) {
      await waitFor(() =>
        expect(screen.queryAllByRole('button', { name: /Izračunaj/ })).toHaveLength(0),
      )
    }
  }
}

describe('odredište se bira zemljom, a zona sledi iz nje', () => {
  const summary = messages.summary
  const aside = () => within(screen.getByRole('complementary'))
  const countryField = () => screen.getByRole('combobox', { name: t.countryLabel })

  beforeEach(() => {
    clearOffer()
  })

  it('zemlja kreće neizabrana, a zone su sklonjene', () => {
    setup()
    expect(countryField()).toHaveValue('')
    expect(screen.queryByRole('radiogroup', { name: t.zoneLabel })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: t.multiCountryOpen })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('izbor zemlje potvrđuje zonu i upisuje odredište u sažetak', async () => {
    const { user } = setup()
    await pickPopular(user, 'TR')

    expect(countryField()).toHaveValue(countryName('TR'))
    // Turska nije „Evropa" — baš ono što bi korisnik sa spiskom zona promašio.
    expect(screen.getByText(t.coverageZone(ZONE_NAMES.world))).toBeInTheDocument()
    expect(aside().getByText(`${countryName('TR')} · ${ZONE_NAMES.world}`)).toBeInTheDocument()
    // Brz izbor bi sada samo ponovio polje.
    expect(screen.queryByRole('group', { name: t.popularLabel })).not.toBeInTheDocument()
  })

  it('kucanje bez kvačica pronalazi zemlju', async () => {
    const { user } = setup()
    await user.type(countryField(), 'spanij')
    await user.click(
      within(await screen.findByRole('listbox')).getByRole('option', {
        name: new RegExp(`^${countryName('ES')}`),
      }),
    )
    expect(screen.getByText(t.coverageZone(ZONE_NAMES.eu))).toBeInTheDocument()
  })

  it('zemlja van šifarnika upućuje na izbor zone', async () => {
    const { user } = setup()
    await user.type(countryField(), 'Atlantida')
    expect(await screen.findByText(t.searchEmpty)).toBeInTheDocument()
  })

  it('zona za put kroz više zemalja zamenjuje izabranu zemlju', async () => {
    const { user } = setup()
    await pickPopular(user, 'TR')
    const group = await openZones(user)
    await user.click(within(group).getAllByRole('radio')[0] as HTMLElement)

    expect(countryField()).toHaveValue('')
    expect(screen.queryByText(t.coverageZone(ZONE_NAMES.world))).not.toBeInTheDocument()
    expect(aside().getByText(summary.zone)).toBeInTheDocument()
    expect(aside().queryByText(summary.destination)).not.toBeInTheDocument()
  })

  it('odbijen pokušaj vodi do polja zemlje i vezuje poruku za njega', async () => {
    const { user } = setup()
    await fillDates(user)
    await pickFromList(user, t.purposeLabel, t.purposes.tourist)

    const next = screen.getAllByRole('button', { name: /Izračunaj/ })
    await user.click(next[next.length - 1] as HTMLElement)

    expect(countryField()).toHaveFocus()
    expect(countryField()).toHaveAccessibleDescription(t.zoneRequired)
  })

  it('vraćena ponuda sa zonom bez zemlje prikazuje izabranu zonu', async () => {
    saveOffer(
      toRestorableOffer(
        (
          [
            { type: 'setZone', zone: 'usa' },
            { type: 'goToStep', index: STEPS.indexOf('cover') },
          ] as const
        ).reduce(offerReducer, initialState()),
      ),
    )
    const user = userEvent.setup()
    render(<App />)

    const back = screen.getAllByRole('button', { name: /Nazad|Prethodni korak/ })
    await user.click(back[back.length - 1] as HTMLElement)

    // Da je panel zatvoren, izbor bi postojao samo u sažetku.
    const group = screen.getByRole('radiogroup', { name: t.zoneLabel })
    expect(within(group).getAllByRole('radio')[2]).toBeChecked()
  })
})

describe('izbor opcija je pristupačan', () => {
  beforeEach(() => {
    clearOffer()
  })

  it('zone su povezana radio grupa, a ne nezavisna dugmad', async () => {
    const { user } = setup()
    const group = await openZones(user)
    const options = within(group).getAllByRole('radio')

    expect(options).toHaveLength(3)
    // Nijedna nije predizabrana: pogrešna zona se ne vidi na ekranu nego tek
    // u bolnici u inostranstvu, pa je aplikacija ne sme pretpostaviti.
    expect(options.some((option) => (option as HTMLInputElement).checked)).toBe(false)
  })

  it('izbor zone menja označenu opciju', async () => {
    const { user } = setup()
    const group = await openZones(user)
    const options = within(group).getAllByRole('radio')

    await user.click(options[2] as HTMLElement)
    expect(options[2]).toBeChecked()
    expect(options[0]).not.toBeChecked()
  })

  it('svrha putovanja kreće neizabrana i nudi sve svrhe', async () => {
    const { user } = setup()
    const select = screen.getByRole('combobox', { name: t.purposeLabel })
    // Turistički pokriva većinu, ali skijanje i rad u inostranstvu su isključeni
    // — pogrešna pretpostavka se otkriva tek pri odbijanju štete.
    expect(select).not.toHaveTextContent(t.purposes.tourist)

    await user.click(select)
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(
      TRIP_PURPOSES.length,
    )
  })

  it('duge stavke padajuće liste prelamaju umesto da se seku', async () => {
    const { user } = setup()
    const select = screen.getByRole('combobox', { name: t.purposeLabel })
    // Izabrana vrednost od 52 znaka bi se inače završila sa „…" na telefonu.
    expect(getComputedStyle(select).whiteSpace).toBe('normal')

    await user.click(select)
    const longest = within(screen.getByRole('listbox')).getByRole('option', {
      name: t.purposes.businessConstruction,
    })
    expect(getComputedStyle(longest).whiteSpace).toBe('normal')
  })

  it('polje datuma poziva na izbor umesto da prikazuje format', async () => {
    const { user } = setup()
    const field = screen.getByRole('textbox', { name: t.startLabel })

    // Podrazumevano polje pikera bi ovde prikazalo „DD. MMMM YYYY." i na klik
    // označilo jedan deo — zato je zamenjeno okidačem sa pravim uputstvom.
    expect(field).toHaveValue('')
    expect(field).toHaveAttribute('placeholder', t.startPlaceholder)
    expect(screen.queryAllByRole('spinbutton')).toHaveLength(0)

    await user.click(field)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('trajanje kreće neizabrano i nosi stanje po izboru', async () => {
    const { user } = setup()
    const group = screen.getByRole('group', { name: t.durationLabel })
    const seven = within(group).getByRole('button', { name: t.dayOption(7) })
    // Ne putuju svi sedam dana, a pogrešno trajanje se otkriva tek kad pokriće
    // istekne usred puta.
    expect(seven).toHaveAttribute('aria-pressed', 'false')

    await user.click(seven)
    expect(seven).toHaveAttribute('aria-pressed', 'true')

    await user.click(within(group).getByRole('button', { name: t.dayOption(15) }))
    expect(seven).toHaveAttribute('aria-pressed', 'false')
  })

  it('više ulazaka nudi pakete od 12 meseci umesto slobodnog trajanja', async () => {
    const { user } = setup()
    const trips = screen.getByRole('radiogroup', { name: t.tripCountLabel })
    await user.click(within(trips).getAllByRole('radio')[1] as HTMLElement)

    const group = screen.getByRole('group', { name: t.durationLabel })
    const firstOption = MULTI_ENTRY_DAY_OPTIONS[0] as number
    expect(
      within(group).getByRole('button', { name: t.multiDayOption(MULTI_ENTRY_MONTHS, firstOption) }),
    ).toBeInTheDocument()

    // Slobodan unos postoji samo kod jednog ulaska.
    expect(screen.queryByRole('button', { name: t.customToggle(MAX_DAYS) })).not.toBeInTheDocument()
  })
})

describe('validacija podataka ugovarača', () => {
  beforeEach(() => {
    clearOffer()
  })

  it('ne pušta dalje bez podataka i vezuje poruku za polje', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))

    expect(screen.getByLabelText(messages.details.name)).toBeInTheDocument()
    await clickNext(user)

    // I dalje na istom koraku.
    expect(screen.getByLabelText(messages.details.name)).toBeInTheDocument()

    const nameField = screen.getByLabelText('Ime')
    expect(nameField).toBeInvalid()
    // Poruka mora biti dostupna preko `aria-describedby`, ne samo vizuelno.
    expect(nameField).toHaveAccessibleDescription('Unesite ime.')
  })

  it('prijavljuje neispravan JMBG, ne samo prekratak', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))

    await user.type(screen.getByLabelText('JMBG'), '0101990710012')
    await clickNext(user)

    expect(screen.getByLabelText('JMBG')).toHaveAccessibleDescription(/nije ispravan/i)
  })

  /*
    Pravilo za JMBG zavisi od državljanstva, a promena državljanstva je ranije
    proveravala samo sebe — poruka pravila za strance ostajala je i posle
    povratka na „Srpsko", iako za domaći JMBG ne važi.
  */
  it('povratak na srpsko državljanstvo sklanja poruku pravila za strance', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))
    await clickNext(user)

    const jmbg = () => screen.getByLabelText(messages.details.jmbg)
    await user.click(screen.getByRole('radio', { name: messages.details.citizenships.foreign }))
    await user.type(jmbg(), '0101990710016')
    await waitFor(() =>
      expect(jmbg()).toHaveAccessibleDescription(messages.validation.jmbgForeignSuffix),
    )

    await user.click(screen.getByRole('radio', { name: messages.details.citizenships.domestic }))
    await waitFor(() =>
      expect(screen.queryByText(messages.validation.jmbgForeignSuffix)).not.toBeInTheDocument(),
    )
    expect(jmbg()).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('sva polja adrese stoje na ekranu od početka, samo su nedostupna', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))

    // Skrivanje polja pomeralo bi raspored pri svakoj promeni grada.
    const municipality = screen.getByRole('combobox', { name: messages.details.municipality })
    const street = screen.getByRole('combobox', { name: messages.details.street })
    expect(municipality).toHaveAttribute('aria-disabled', 'true')
    expect(street).toHaveAttribute('aria-disabled', 'true')

    // Grad sa jednom opštinom je popunjava, ali polje ostaje nedostupno.
    await pickFromList(user, messages.details.city, 'Kragujevac')
    expect(screen.getByRole('combobox', { name: messages.details.municipality })).toHaveTextContent(
      'Kragujevac',
    )
    expect(
      screen.getByRole('combobox', { name: messages.details.street }),
    ).not.toHaveAttribute('aria-disabled', 'true')
  })

  it('grad sa više opština otvara izbor opštine', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))

    await pickFromList(user, messages.details.city, 'Beograd')
    // Beograd ima više opština, pa se izbor otvara umesto da bude popunjen.
    const municipality = screen.getByRole('combobox', { name: messages.details.municipality })
    expect(municipality).not.toHaveAttribute('aria-disabled', 'true')

    await pickFromList(user, messages.details.municipality, 'Zvezdara')
    expect(screen.getByRole('combobox', { name: messages.details.municipality })).toHaveTextContent(
      'Zvezdara',
    )
    // Ulica se otvara tek kad je opština poznata.
    expect(screen.getByRole('combobox', { name: messages.details.street })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('izbor iz kaskade adrese sklanja poruku ispod polja', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))
    await clickNext(user)

    expect(screen.getByText(messages.validation.cityRequired)).toBeInTheDocument()

    /*
      `setValue` sam po sebi ne pokreće proveru — bez `shouldValidate` je crvena
      poruka ostajala ispod polja i kad je grad izabran.
    */
    await pickFromList(user, messages.details.city, 'Kragujevac')
    expect(screen.queryByText(messages.validation.cityRequired)).not.toBeInTheDocument()
    // Kaskada je usput popunila opštinu, pa i ta poruka mora da nestane.
    expect(screen.queryByText(messages.validation.municipalityRequired)).not.toBeInTheDocument()

    // Ulica je i dalje prazna — njena poruka ostaje.
    expect(screen.getByText(messages.validation.streetRequired)).toBeInTheDocument()
  })

  it('odbijen pokušaj odvodi do prvog neispravnog polja, i to vidljivog', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))

    // Sve popunjeno osim adrese — prvo neispravno polje je padajuća lista grada.
    await user.type(screen.getByLabelText(messages.details.name), 'Marko')
    await user.type(screen.getByLabelText(messages.details.surname), 'Petrović')
    await user.type(screen.getByLabelText(messages.details.email), 'marko@mail.rs')
    await user.type(screen.getByLabelText(new RegExp(messages.details.phone)), '641234567')
    await user.type(screen.getByLabelText(messages.details.jmbg), '0101990710016')

    await clickNext(user)

    const city = screen.getByRole('combobox', { name: messages.details.city })
    // Kapija ovog koraka je asinhrona (RHF), pa fokus stiže posle klika.
    await waitFor(() => expect(city).toHaveFocus())
    /*
      Vidljivi `div[role=combobox]`, ne MUI-jev skriveni `input`. Da fokusiranje
      prepustimo RHF-u, pogodio bi taj skriveni — Chrome to prijavljuje kao
      grešku, a čitač ekrana dobija fokus na sakriven element.
    */
    expect(city.closest('[aria-hidden="true"]')).toBeNull()
  })

  /*
    Posle odbijenog pokušaja RHF gasi grešku polja čim ono postane ispravno, pa
    se „prvo neispravno polje" menja sa svakim slovom. Fokus je ranije pratio tu
    promenu: „Nikola" je završavalo kao „N" u imenu, „i" u prezimenu, „kol" u
    mejlu.
  */
  it('kucanje posle odbijenog pokušaja ne seli fokus na sledeće polje', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))
    await clickNext(user)

    const name = screen.getByLabelText(messages.details.name)
    await waitFor(() => expect(name).toHaveFocus())

    await user.keyboard('Nikola')
    expect(name).toHaveValue('Nikola')
    expect(name).toHaveFocus()
    expect(screen.getByLabelText(messages.details.surname)).toHaveValue('')
  })

  it('podaci ugovarača stižu u ponudu tek kad prođu proveru', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))

    await user.type(screen.getByLabelText(messages.details.name), 'Marko')
    await clickNext(user)

    /*
      Forma drži svoje stanje dok se ne preda — nepotpuni podaci ne smeju da
      iscure u ponudu. Da su curili, korak bi imao dva izvora istine.
    */
    expect(screen.getByLabelText(messages.details.name)).toHaveValue('Marko')
    expect(localStorage.getItem('putno-osiguranje/ponuda') ?? '').not.toContain('Marko')
  })

  it('prolazi dalje kada su podaci ispravni', async () => {
    const { user } = setup()
    await clickNext(user, STEPS.indexOf('details'))

    await user.type(screen.getByLabelText('Ime'), 'Marko')
    await user.type(screen.getByLabelText('Prezime'), 'Petrović')
    await user.type(screen.getByLabelText('E-mail'), 'marko@mail.rs')
    await user.type(screen.getByLabelText(messages.details.phone), '641234567')
    await user.type(screen.getByLabelText('JMBG'), '0101990710016')

    // Adresa je kaskada iz PTT šifarnika: grad → opština → ulica → broj.
    // Kragujevac ima jednu opštinu, pa reducer taj korak popunjava sam.
    await pickFromList(user, messages.details.city, 'Kragujevac')
    await pickFromList(user, messages.details.street, 'Kralja Petra I')
    await user.type(screen.getByLabelText(messages.details.houseNumber), '4')

    await clickNext(user)
    expect(screen.getByText(messages.pay.totalLabel)).toBeInTheDocument()
  })
})

describe('otkaz putovanja traži podatke o aranžmanu', () => {
  beforeEach(() => {
    clearOffer()
  })

  /*
    Podrazumevani polazak je danas + 7 dana, a otkaz putovanja traži najmanje 15
    — pa je dodatak tada isključen. Zato se korak pokrića doseže preko sačuvane
    ponude sa dovoljno udaljenim datumom, istim putem kojim se ponuda i nastavlja.
  */
  const resumeAtCover = (daysUntilStart = 30) => {
    let state = initialState()
    for (const action of [
      { type: 'setStartDate', iso: toIso(addDays(today(), daysUntilStart)) },
      { type: 'goToStep', index: STEPS.indexOf('cover') },
    ] as const) {
      state = offerReducer(state, action)
    }
    saveOffer(toRestorableOffer(state))
    return { user: userEvent.setup(), ...render(<App />) }
  }

  it('polja o aranžmanu se pojavljuju tek kad je dodatak izabran', async () => {
    const { user } = resumeAtCover()

    expect(screen.queryByLabelText(messages.extras.contractLabel)).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: /Otkaz putovanja/i }))
    expect(screen.getByLabelText(messages.extras.contractLabel)).toBeInTheDocument()
  })

  /*
    Doplata je udeo cene aranžmana, a ta se cena unosi tek posle izbora. Iznos 0
    bi tvrdio da je dodatak besplatan.
  */
  it('pre unosa cene aranžmana kaže kako se doplata računa, a ne „+0 RSD"', () => {
    resumeAtCover()
    const rate = (TARIFF.cancellationRate * 100).toLocaleString('sr-RS')

    expect(screen.getByText(messages.extras.cancellationRate(rate))).toBeInTheDocument()
    expect(screen.queryByText(/^\+0 RSD$/)).not.toBeInTheDocument()
  })

  it('nedostupan dodatak ne nosi cenu, a razlog ostaje napisan', () => {
    resumeAtCover(TARIFF.cancellationMinLeadDays - 1)
    const rate = (TARIFF.cancellationRate * 100).toLocaleString('sr-RS')

    expect(screen.getByRole('checkbox', { name: /Otkaz putovanja/i })).toBeDisabled()
    expect(screen.queryByText(messages.extras.cancellationRate(rate))).not.toBeInTheDocument()
    expect(screen.queryByText(/^\+.*RSD$/)).not.toBeInTheDocument()
    expect(
      screen.getByText(
        messages.extras.cancellationUnavailableTooLate(TARIFF.cancellationMinLeadDays),
      ),
    ).toBeInTheDocument()
  })

  it('ne pušta dalje dok aranžman nije popunjen', async () => {
    const { user } = resumeAtCover()
    await user.click(screen.getByRole('checkbox', { name: /Otkaz putovanja/i }))

    await clickNext(user)
    // I dalje na koraku pokrića — polje ugovora je označeno kao neispravno.
    expect(screen.getByLabelText(messages.extras.contractLabel)).toBeInvalid()
  })
})

describe('napredak', () => {
  it('objavljuje popunjenost faza čitaču ekrana', async () => {
    const { user } = setup()
    const bars = screen.getAllByRole('progressbar')
    expect(bars).toHaveLength(4)
    // Tekući korak je „u toku", ne završen.
    expect(bars[0]).toHaveAttribute('aria-valuenow', '50')

    await clickNext(user)
    expect(screen.getAllByRole('progressbar')[0]).toHaveAttribute('aria-valuenow', '100')
  })

  it('imenuje sve korake, ne samo tekući', () => {
    setup()
    // Na telefonu se koraci vide skraćeno, ali čitač ekrana dobija puno ime.
    for (const phase of messages.phases) {
      expect(screen.getAllByRole('progressbar', { name: new RegExp(phase.name) })).not.toHaveLength(
        0,
      )
      expect(screen.getAllByText(phase.short).length).toBeGreaterThan(0)
    }
  })

  it('završen korak je označen stanjem, ne samo bojom', async () => {
    const { user } = setup()
    const [first] = messages.phases
    const named = (status: string) =>
      screen.getAllByRole('progressbar', { name: `${first?.name} — ${status}` })

    expect(named(messages.phaseStatus.current)).not.toHaveLength(0)

    await clickNext(user)
    expect(named(messages.phaseStatus.done)).not.toHaveLength(0)
  })
})

describe('prvi korak ne tvrdi ono što još nije izabrano', () => {
  beforeEach(() => {
    clearOffer()
  })

  it('kraj pokrića se ne najavljuje dok trajanje nije izabrano', async () => {
    const { user } = setup()
    const coverageUntil = new RegExp(`^${t.coverageUntil('')}`)

    await user.click(screen.getByRole('textbox', { name: t.startLabel }))
    const dialog = await screen.findByRole('dialog')
    const days = within(dialog)
      .getAllByRole('gridcell')
      .filter((day) => day.getAttribute('aria-disabled') !== 'true' && !day.hasAttribute('disabled'))
    await user.click(days[days.length - 1] as HTMLElement)

    expect(screen.queryByText(coverageUntil)).not.toBeInTheDocument()

    await user.click(
      within(screen.getByRole('group', { name: t.durationLabel })).getByRole('button', {
        name: t.dayOption(7),
      }),
    )
    expect(screen.getByText(coverageUntil)).toBeInTheDocument()
  })

  /*
    Paket se bira tek na drugom koraku. Iznos po putniku pre toga bi bio
    izračunat iz zamenske vrednosti, ne iz izbora korisnika.
  */
  it('ne prikazuje iznos po putniku dok paket nije izabran', async () => {
    const { user } = setup()
    const ageRow = () => screen.getByText(messages.travelers.ageGroupLabel).parentElement as HTMLElement

    expect(within(ageRow()).queryByText(/RSD$/)).not.toBeInTheDocument()

    await clickNext(user)
    await user.click(screen.getByRole('radio', { name: /^Standard/ }))
    const back = screen.getAllByRole('button', { name: /Nazad|Prethodni korak/ })
    await user.click(back[back.length - 1] as HTMLElement)

    // Kad paket postoji, iznos je tačan i vraća se.
    expect(within(ageRow()).getByText(/RSD$/)).toBeInTheDocument()
  })
})

describe('sažetak prikazuje samo odlučeno', () => {
  const summary = messages.summary

  /*
    Upiti idu kroz sam sažetak, a ne kroz celu stranu: „Nivo pokrića" stoji i na
    karticama paketa, pa bi provera po celom dokumentu merila pogrešnu stvar.
  */
  const aside = () => within(screen.getByRole('complementary'))

  /** Bira Standard bez napuštanja koraka pokrića. */
  const choosePlan = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole('radio', { name: /^Standard/ }))

  /** Nazad — isto dugme stoji u bočnom sažetku i u lepljivom podnožju. */
  const clickBack = async (user: ReturnType<typeof userEvent.setup>) => {
    const buttons = screen.getAllByRole('button', { name: /Nazad|Prethodni korak/ })
    await user.click(buttons[buttons.length - 1] as HTMLElement)
  }

  it('na prvom koraku ne tvrdi izbore koje korisnik nije napravio', () => {
    setup()

    // Ništa od onoga što menja pokriće nije pretpostavljeno.
    for (const label of [
      summary.period,
      summary.destination,
      summary.zone,
      summary.purpose,
      summary.plan,
    ]) {
      expect(aside().queryByText(label)).not.toBeInTheDocument()
    }
    // Ni njihove posledice — otkaz i popust prate cenu.
    expect(aside().queryByText(summary.cancellation)).not.toBeInTheDocument()
    expect(aside().queryByText(summary.discount)).not.toBeInTheDocument()

    // Vrsta osiguranja i putnici imaju podrazumevane vrednosti: greška se tu
    // vidi odmah na ekranu, pa pretpostavka štedi vreme umesto da ga krade.
    expect(aside().getByText(summary.packageType)).toBeInTheDocument()
    expect(aside().getByText(summary.travelers)).toBeInTheDocument()
  })

  it('fokusira vidljivu kontrolu, ne skriveni MUI input', async () => {
    const { user } = setup()

    // Sve osim svrhe — da prvo neizabrano polje bude padajuća lista.
    await fillDates(user)
    await pickPopular(user, 'GR')

    const next = screen.getAllByRole('button', { name: /Izračunaj/ })
    await user.click(next[next.length - 1] as HTMLElement)

    /*
      MUI uz vidljivi `div[role=combobox]` renderuje i skriveni `input`
      (`aria-hidden="true"`). Fokus na njemu Chrome prijavljuje kao grešku, jer
      korisnik čitača ekrana dobija fokus na nešto što mu je sakriveno.
    */
    const focused = document.activeElement as HTMLElement
    expect(focused).toBe(screen.getByRole('combobox', { name: t.purposeLabel }))
    expect(focused.closest('[aria-hidden="true"]')).toBeNull()
  })

  it('vodi do prvog neizabranog polja umesto da samo odbije', async () => {
    const { user } = setup()

    const next = screen.getAllByRole('button', { name: /Izračunaj/ })
    await user.click(next[next.length - 1] as HTMLElement)

    // Sve poruke stoje uz svoja polja, a ne uz dugme.
    for (const message of [t.startRequired, t.durationRequired, t.zoneRequired, t.purposeRequired]) {
      expect(screen.getByText(message)).toBeInTheDocument()
    }

    // Fokus ide na prvo po redosledu na ekranu — datum, ne odredište.
    expect(screen.getByRole('combobox', { name: t.countryLabel })).not.toHaveFocus()
  })

  it('umesto cene najavljuje kada se računa, umesto da ostavi prazno', async () => {
    const { user } = setup()
    expect(aside().getByText(summary.premiumPending)).toBeInTheDocument()
    expect(aside().queryByText(summary.totalWithTax)).not.toBeInTheDocument()

    await clickNext(user)
    // Na koraku pokrića uputstvo postaje konkretno.
    expect(aside().getByText(summary.premiumNeedsPlan)).toBeInTheDocument()
  })

  it('izbor nivoa pokrića otvara cenu i prateće redove', async () => {
    const { user } = setup()
    await clickNext(user)
    await choosePlan(user)

    expect(aside().getByText(summary.plan)).toBeInTheDocument()
    expect(aside().getByText(summary.cancellation)).toBeInTheDocument()
    expect(aside().getByText(summary.totalWithTax)).toBeInTheDocument()
  })

  it('povratak na prvi korak ne poništava odluku', async () => {
    const { user } = setup()
    await clickNext(user)
    await choosePlan(user)
    await clickBack(user)

    // Uslov je izbor, a ne tekući korak — cena jednom prikazana ne nestaje.
    expect(aside().getByText(summary.plan)).toBeInTheDocument()
    expect(aside().getByText(summary.totalWithTax)).toBeInTheDocument()
  })

  it('ne pušta sa koraka pokrića dok nivo nije izabran', async () => {
    const { user } = setup()
    await clickNext(user)

    const standard = screen.getByRole('radio', { name: /^Standard/ })
    // Pre pokušaja nema greške — korak se ne otvara crven.
    expect(screen.queryByText(messages.cover.planRequired)).not.toBeInTheDocument()

    const next = screen.getAllByRole('button', { name: /Nastavi/ })
    await user.click(next[next.length - 1] as HTMLElement)

    // I dalje na pokriću, sa porukom vezanom za grupu — ne samo uz dugme.
    expect(standard).toBeInTheDocument()
    expect(screen.getByText(messages.cover.planRequired)).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: messages.cover.planGroupLabel })).toHaveAccessibleDescription(
      messages.cover.planRequired,
    )
    // Fokus ide na problem: na telefonu su kartice van ekrana kad se pritisne
    // dugme u lepljivom podnožju.
    expect(standard).toHaveFocus()
  })
})

describe('saglasnost sa uslovima', () => {
  /** Popunjava sve do koraka plaćanja, sa ispravnim podacima ugovarača. */
  const goToPayStep = async (user: ReturnType<typeof userEvent.setup>) => {
    await clickNext(user, STEPS.indexOf('details'))

    await user.type(screen.getByLabelText(messages.details.name), 'Marko')
    await user.type(screen.getByLabelText(messages.details.surname), 'Petrović')
    await user.type(screen.getByLabelText(messages.details.email), 'marko@mail.rs')
    await user.type(screen.getByLabelText(new RegExp(messages.details.phone)), '641234567')
    await user.type(screen.getByLabelText(messages.details.jmbg), '0101990710016')
    await pickFromList(user, messages.details.city, 'Kragujevac')
    await pickFromList(user, messages.details.street, streetsOf('Kragujevac', 'Kragujevac')[0] as string)
    await user.type(screen.getByLabelText(messages.details.houseNumber), '24')

    await clickNext(user)
  }

  it('odbijen pokušaj odvodi do polja saglasnosti, ne samo do poruke', async () => {
    const { user } = setup()
    await goToPayStep(user)

    const terms = screen.getByRole('checkbox', { name: new RegExp(messages.pay.termsPrefix) })
    expect(terms).not.toBeChecked()
    expect(screen.queryByText(messages.pay.termsError)).not.toBeInTheDocument()

    const pay = screen.getAllByRole('button', { name: /Plati|Generiši/ })
    await user.click(pay[pay.length - 1] as HTMLElement)

    // Saglasnost je na dnu dugačkog ekrana — poruka bez odvođenja ostaje ispod ivice.
    expect(screen.getByText(messages.pay.termsError)).toBeInTheDocument()
    expect(terms).toHaveFocus()
  })
})

describe('traženje premije', () => {
  it('zaključava dugme dok se čeka odgovor i ne šalje dva zahteva', async () => {
    const { user } = setup()
    await fillBasics(user)

    const button = screen.getAllByRole('button', { name: /Izračunaj/ }).at(-1) as HTMLElement

    /*
      Dvostruki klik je uobičajen kad prelaz nije trenutan. Zahtev se pamti u
      `ref`-u, pa drugi klik dobija isti — sa `useState` bi stigao pre prvog
      rendera i poziv servisu bi otišao dvaput.
    */
    await user.click(button)
    await user.click(button)

    await waitFor(() =>
      expect(screen.queryAllByRole('button', { name: /Izračunaj/ })).toHaveLength(0),
    )
    // Jedan prelaz, ne dva — korak pokrića, a ne korak podataka.
    expect(screen.getByRole('radio', { name: /^Standard/ })).toBeInTheDocument()
  })

  it('sažetak i dalje najavljuje da premija tek stiže', async () => {
    const { user } = setup()
    await fillBasics(user)

    // Dok cena ne stigne, na njenom mestu stoji objašnjenje, ne prazno polje.
    expect(
      within(screen.getByRole('complementary')).getByText(messages.summary.premiumPending),
    ).toBeInTheDocument()
    expect(screen.queryByText(messages.summary.totalWithTax)).not.toBeInTheDocument()
  })
})
