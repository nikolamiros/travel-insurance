/**
 * Svi korisnički vidljivi tekstovi na jednom mestu.
 *
 * Nije uvedena i18n biblioteka jer je za sada potrebna samo latinica — ali
 * pošto nijedan tekst ne stoji u JSX-u, dodavanje ćirilice ili engleskog svodi
 * se na drugi objekat istog oblika i `useMessages()` prekidač.
 */

export const messages = {
  app: {
    /** Tekstualna zamena za logotip (alt). */
    brandName: 'Generali',
    title: 'Putno osiguranje',
    assistancePhone: '+381 11 222 0 555',
    assistanceLabel: 'Asistencija 24/7',
    assistanceNote: 'i tokom putovanja',
    currency: 'RSD',
    totalSuffix: 'RSD ukupno',
  },

  /**
   * Nazivi koraka prate pravi sajt; bez podnaslova, ime koraka je dovoljno.
   *
   * `short` postoji zbog telefona: puna imena u traci od četiri koraka na 360px
   * daju kolone od ~80px, u koje „Podaci o osiguraniku" ne staje ni prelomljeno.
   * Skraćenice su birane tako da ostanu međusobno razlučive.
   */
  phases: [
    { name: 'Osnovni podaci', short: 'Podaci' },
    { name: 'Obračun premije', short: 'Premija' },
    { name: 'Podaci o osiguraniku', short: 'Osiguranik' },
    { name: 'Plaćanje', short: 'Plaćanje' },
  ],

  /** Pristupačna dopuna uz broj koraka — boja i kvačica same ne prenose stanje. */
  phaseStatus: {
    done: 'završeno',
    current: 'u toku',
    upcoming: 'predstoji',
  },

  /**
   * Poruke validacije. Do sada su stajale u `domain/validation.ts` — jedini
   * korisniku vidljiv tekst van ovog fajla. Šema ih odavde čita, pa pravilo
   * „nijedan tekst izvan `messages`" konačno važi bez izuzetka.
   */
  validation: {
    nameRequired: 'Unesite ime.',
    surnameRequired: 'Unesite prezime.',
    emailRequired: 'Unesite e-mail — na njega šaljemo polisu.',
    emailInvalid: 'Proverite e-mail adresu.',
    phoneRequired: 'Unesite broj telefona.',
    cityRequired: 'Izaberite grad.',
    municipalityRequired: 'Izaberite opštinu.',
    streetRequired: 'Izaberite ulicu.',
    houseNumberRequired: 'Unesite kućni broj.',
    citizenshipCountryRequired: 'Izaberite državu državljanstva.',
    jmbgRequired: 'Unesite JMBG.',
    jmbgRequiredForeign: 'Unesite datum rođenja i šest nula.',
    jmbgLength: 'JMBG ima 13 cifara.',
    jmbgMissing: (missing: number) =>
      `Nedostaje još ${missing} ${missing === 1 ? 'cifra' : missing < 5 ? 'cifre' : 'cifara'}.`,
    jmbgInvalid: 'JMBG nije ispravan — proverite cifre.',
    jmbgDateInvalid: 'Datum rođenja nije ispravan — proverite cifre.',
    jmbgForeignSuffix: 'Posle datuma rođenja idu šest nula.',

    cardNumberIncomplete: 'Unesite ceo broj kartice.',
    cardNumberInvalid: 'Broj kartice nije ispravan.',
    cardExpiryFormat: 'Format MM/GG.',
    cardExpiryMonth: 'Mesec 01–12.',
    cardExpired: 'Kartica je istekla.',
    cardCvv: (digits: number) => `${digits} cifre sa poleđine.`,
    cardHolder: 'Unesite ime sa kartice.',
  },

  resume: {
    text: 'Nastavljate tamo gde ste stali — podaci o putovanju su sačuvani na ovom uređaju.',
    dismiss: 'U redu',
    restart: 'Počnite iznova',
  },

  nav: {
    next: 'Nastavite',
    /*
      Prvi korak ne vodi samo dalje — njime se traži premija. Dok je pisalo
      „Nastavite", izostanak cene u sažetku je izgledao kao propust; ovako je
      najava. Isti poziv će sutra ići servisu za tarifiranje.
    */
    calculate: 'Izračunajte premiju',
    back: 'Nazad',
    backLong: 'Prethodni korak',
  },

  trust: [
    'Polisa na mejlu u roku od 2 minuta',
    'Asistencija 24/7 na srpskom jeziku',
    'Odustajanje bez naknade do početka putovanja',
  ],

  dates: {
    title: 'Kada putujete?',
    startLabel: 'Početak osiguranja',
    /*
      Tri polja prvog koraka koja aplikacija ne sme da pretpostavi. Poruke se
      pojavljuju tek posle pokušaja da se ide dalje, i stoje uz samo polje —
      ne uz dugme na drugom kraju ekrana.
    */
    startPlaceholder: 'Odaberite datum polaska',
    startRequired: 'Izaberite datum početka osiguranja.',
    durationRequired: 'Izaberite trajanje osiguranja.',
    zoneRequired: 'Upišite zemlju u koju putujete ili izaberite zonu.',
    purposeRequired: 'Izaberite svrhu putovanja.',
    legendStart: 'početak',
    previousMonth: 'Prethodni mesec',
    nextMonth: 'Sledeći mesec',
    legendCovered: 'pokriveni dani',
    durationLabel: 'Trajanje osiguranja',
    dayOption: (days: number) => `${days} dana`,
    /** „12 meseci · 30 dana" — polisa važi godinu, dani su ukupno vreme na putu. */
    multiDayOption: (months: number, days: number) => `${months} meseci · ${days} dana`,
    multiHint: (months: number) =>
      `Polisa važi ${months} meseci. Izabrani broj dana je ukupno vreme provedeno na putovanjima.`,
    customToggle: (max: number) => `Drugi broj dana (1–${max})`,
    customToggleOpen: 'Tačan broj dana',
    customFieldLabel: 'Broj dana',
    decrement: 'Jedan dan manje',
    increment: 'Jedan dan više',
    daysUnit: 'dana',
    coverageUntil: (date: string) => `Pokriće do ${date}`,
    tripCountLabel: 'Broj putovanja',
    zoneLabel: 'Zona putovanja',
    /*
      Pitanje se postavlja jezikom putnika — zemljom. Zona je klasifikacija
      osiguravača; korisnik je vidi kao posledicu izbora, a bira je samo kad
      putuje kroz više zemalja.
    */
    countryLabel: 'Zemlja putovanja',
    // Razrešava nedoumicu: traži se država, ne grad („Dubai" ne bi pogodio ništa).
    countryPlaceholder: 'Država, npr. Grčka ili Turska',
    popularLabel: 'Česta odredišta',
    // Natpisi dugmadi u polju — čitač ekrana ih izgovara; MUI ih nosi na engleskom.
    countryClear: 'Obrišite zemlju',
    countryOpen: 'Prikažite sve zemlje',
    countryClose: 'Zatvorite listu zemalja',
    coverageZone: (zone: string) => `Zona pokrića: ${zone}`,
    multiCountryOpen: 'Putujete u više zemalja? Izaberite zonu',
    multiCountryClose: 'Sakrijte zone',
    searchEmpty:
      'Te zemlje nema na listi. Izaberite zonu ispod — „Svet“ pokriva sve osim SAD, Kanade i Japana.',
    /**
     * Bez opisa: „12 meseci · N dana" u trajanju ispod već objašnjava šta znači
     * više ulazaka, a jednoredne pločice ostaju iste visine.
     */
    trips: {
      single: 'Jedan ulazak',
      multi: 'Više ulazaka',
    },
    packageLabel: 'Vrsta osiguranja',
    packages: {
      individual: { label: 'Individualno', desc: 'Jedan putnik' },
      family: { label: 'Porodično', desc: 'Roditelji i deca' },
    },
    /** Uslov porodične polise — prikazuje se tek kada je taj paket izabran. */
    familyNote:
      'Po porodičnoj polisi/potvrdi mogu se osigurati partneri ili najmanje jedan ' +
      'roditelj/staratelj i najviše petoro dece do 18 godina starosti.',
    purposeLabel: 'Svrha putovanja',
    /** Formulacije preuzete sa generali.rs. */
    purposes: {
      tourist: 'Turistički',
      touristSport: 'Turistički sa skijanjem i dodatnim sportskim aktivnostima',
      business: 'Poslovno',
      businessTemporaryWork: 'Poslovno-privremeni rad u inostranstvu',
      competition: 'Takmičenje, trening',
      businessConstruction: 'Poslovno-učešće u građevinskim radovima',
    },
    promoLabel: 'Promo kod',
    promoApplied: (percent: number) => `Kod je prihvaćen — popust ${percent}%`,
    promoInvalid: 'Kod nije prepoznat',
  },

  zone: {
    title: 'Gde putujete?',
  },

  travelers: {
    title: 'Ko putuje?',
    // — Porodična polisa —
    familyTitle: 'Ko je na polisi?',
    adultCountLabel: 'Broj partnera/roditelja',
    childCountLabel: 'Broj dece',
    adult: (n: number) => `Partner/roditelj ${n}`,
    child: (n: number) => `Dete ${n}`,
    childAgeNote: 'Do 18 godina',
    decrement: (what: string) => `${what} — jedan manje`,
    increment: (what: string) => `${what} — jedan više`,
    adultCount: (n: number) => (n === 1 ? '1 odrasli' : `${n} odraslih`),
    childCount: (n: number) => (n === 1 ? '1 dete' : `${n} dece`),
    /** Formulacije preuzete sa generali.rs. */
    ageLabels: {
      '0-18': 'do 18',
      '18-70': '18–70',
      '70-75': '70–75',
      '75-86': '75–86',
      '86+': 'preko 86',
    } as const,
    /** Puni oblik za padajuću listu — kraći oblik ide u sažetak. */
    ageOptions: {
      '0-18': 'Do 18 godina',
      '18-70': '18 do 70 godina',
      '70-75': '70 do 75 godina',
      '75-86': '75 do 86 godina',
      '86+': 'Preko 86 godina',
    } as const,
    ageGroupLabel: 'Starosna grupa putnika',
    note: 'Cena zavisi od godina svakog putnika. Imena unosimo posle plaćanja.',
  },

  cover: {
    title: 'Izaberite nivo pokrića',
    plans: {
      standard: {
        name: 'Standard',
        highlights: [
          'Lečenje i hitna pomoć',
          'Evakuacija i repatrijacija',
          '24/7 asistencija na srpskom',
        ],
      },
      premium: {
        name: 'Premium',
        highlights: [
          'Sve iz Standarda',
          'Prtljag, kašnjenje, pravna pomoć',
          'Invaliditet i nezgoda',
        ],
      },
    },
    sumInsuredLabel: 'Osigurana suma',
    /** Izbor mora da se vidi i bez razlikovanja boja (WCAG 1.4.1). */
    selectedBadge: 'Izabrano',
    showDetails: 'Pogledajte sve što pokriva',
    hideDetails: 'Sakrijte detalje',
    included: 'Uključeno',
    notIncluded: '—',
    discountNote: 'U cenu je uračunat popust od 5% za onlajn kupovinu.',
    planGroupLabel: 'Nivo pokrića',
    /*
      Dugme imenuje odredište, kao i na ostalim koracima („Izračunajte premiju",
      „Nastavite na plaćanje"). Ranije je pisalo „Nastavite bez dodataka" /
      „…sa dodatkom": natpis se menjao pri čekiranju otkaza, pa je glavna akcija
      bila pokretna meta, a govorila je o dodatku umesto o tome kuda vodi.
    */
    nextCta: 'Nastavite na podatke',
    planRequired: 'Izaberite nivo pokrića da biste nastavili.',
    coverageRows: [
      'Usluge medicinske asistencije',
      'Troškovi lečenja u inostranstvu',
      'Medicinska evakuacija i repatrijacija',
      'Dodatne usluge asistencije',
      'Pokriće lične odgovornosti',
      'Raniji povratak sa putovanja',
      'Neprijatnosti prilikom putovanja',
      'Pravna pomoć tokom putovanja',
      'Invaliditet i smrt usled nezgode',
    ],
  },

  extras: {
    title: 'Dodatna pokrića',
    cancellationTitle: 'Otkaz putovanja',
    cancellationDesc:
      'Vraćamo uplaćeni aranžman ako putovanje otkažete zbog bolesti ili nepredviđene okolnosti.',
    cancellationNote: (minDays: number) =>
      `Moguće samo najmanje ${minDays} dana pre početka osiguranja.`,
    /** Nedostupnost ima dva razloga — poruka mora da kaže tačno koji. */
    cancellationUnavailableTripType: 'Dostupno samo uz polisu za jedno putovanje.',
    cancellationUnavailableTooLate: (minDays: number) =>
      `Rok je prošao — otkaz se ugovara najmanje ${minDays} dana pre početka putovanja.`,
    /** Iznos se ne zna dok nije uneta cena aranžmana — zato se kaže kako se računa. */
    cancellationRate: (percent: string) => `+${percent}% cene aranžmana`,

    // — Podaci o aranžmanu, traže se tek kad je otkaz izabran —
    agencyLabel: 'Turistička agencija',
    contractLabel: 'Broj ugovora',
    tripPriceLabel: 'Cena putovanja u RSD',
    maxRefundNote: (amount: string) =>
      `Za individualna putovanja maksimalni iznos naknade je ${amount} dinara.`,
    baggageGift:
      'Uz otkaz putovanja poklanjamo osiguranje prtljaga — do 300 EUR ako je prtljag ' +
      'uništen ili izgubljen, u dinarskoj protivvrednosti na dan plaćanja.',
    agencyRequired: 'Izaberite turističku agenciju.',
    contractRequired: 'Unesite broj ugovora.',
    tripPriceRequired: 'Unesite cenu putovanja.',
    /**
     * Spisak agencija je privremeno u kodu.
     * TODO: zameniti odgovorom servisa; agencije se menjaju bez izmene aplikacije.
     */
    agencies: ['Nije preko agencije', 'Kon Tiki', 'Big Blue', 'Filip Travel', 'Barcelo'],
  },

  details: {
    /*
      Jednina je namerna i ne zavisi od broja putnika: obrazac uzima podatke
      **jedne** osobe — ugovarača — bez obzira na to koliko ih putuje. Imena
      saputnika se prikupljaju posle plaćanja (vidi `travelers.note`).
    */
    title: 'Podaci o osiguraniku',
    /*
      Bez primera u praznim poljima („npr. Marko"). Oznaka u polju već kaže šta
      se traži, a primer imena ne razrešava nikakvu nedoumicu — samo puni ekran
      tekstom koji se mora pročitati da bi se odbacio.

      Ostao je jedan, uz telefon, jer odgovara na pravo pitanje: da li se kuca
      vodeća nula (064) kad pozivni broj već stoji ispred polja.
    */
    name: 'Ime',
    surname: 'Prezime',
    email: 'E-mail',
    // „Telefon", ne „Mobilni telefon": većina ostavi mobilni, ali fiksni je
    // jednako ispravan kontakt i suženo ime ga izgleda kao da ne prihvatamo.
    phone: 'Telefon',
    phonePlaceholder: '64 123 4567',
    phoneDialCode: '+381',
    phoneCountry: 'Srbija',
    jmbg: 'JMBG',
    /*
      Državljanstvo stoji **iznad** JMBG-a, iako ga pravi sajt stavlja ispod uz
      tooltip. Ono određuje šta se u polje uopšte upisuje, pa pitanje mora doći
      pre odgovora — inače korisnik otkuca matični broj pa sazna da je trebalo
      drugačije.
    */
    citizenshipLabel: 'Državljanstvo',
    citizenships: {
      domestic: 'Srpsko',
      foreign: 'Strano',
      dual: 'Dvojno',
    },
    citizenshipCountryLabel: 'Država državljanstva',
    /** Strani državljanin nema matični broj — upisuje datum rođenja i šest nula. */
    jmbgNoteForeign: 'Datum rođenja (DDMMGGG) i šest nula — npr. 0706991000000.',
    /*
      TODO (potvrditi sa osiguravačem): važi li isto upozorenje i za dvojno
      državljanstvo. Na generali.rs se prikazuje uz „Strano"; za „Dvojno" nemamo
      potvrdu, pa se ne izmišlja.
    */
    foreignCoverageWarning:
      'Sa isključivo stranim državljanstvom niste pokriveni u zemlji svog državljanstva.',
    address: 'Adresa stanovanja',
    city: 'Grad',
    municipality: 'Opština',
    street: 'Ulica',
    houseNumber: 'Broj',
    /** Grad, opština i poštanski broj stižu uz ulicu — prikazuju se kao potvrda. */
    resolvedAddress: (municipality: string, postalCode: string, city: string) =>
      `${municipality} · ${postalCode} ${city}`,
    nextCta: 'Nastavite na plaćanje',
  },

  pay: {
    methodLabel: 'Način plaćanja',
    methods: {
      card: { label: 'Platnom karticom', desc: 'Polisa odmah' },
      slip: { label: 'Uplatnicom', desc: 'Polisa nakon uplate' },
    },
    totalLabel: 'Ukupno za naplatu',
    totalNote: 'Sa porezom, bez dodatnih naknada',
    termsPrefix: 'Pročitao/la sam i prihvatam',
    termsGeneral: 'opšte uslove korišćenja',
    termsTravel: 'uslove putnog osiguranja',
    termsSuffix: 'i važne informacije za ugovarača.',
    termsError: 'Potvrdite da prihvatate uslove.',
    payCta: (amount: string) => `Platite ${amount}`,
    slipCta: 'Generišite uplatnicu',
    cardNote: 'Sigurno plaćanje · 3-D Secure',
    slipNote: 'Nalog sa IPS QR kodom',
  },

  summary: {
    asideTitle: 'Vaše osiguranje',
    period: 'Period',
    destination: 'Odredište',
    zone: 'Zona',
    packageType: 'Vrsta osiguranja',
    travelers: 'Putnici',
    purpose: 'Svrha putovanja',
    plan: 'Nivo pokrića',
    cancellation: 'Otkaz putovanja',
    discount: 'Popust',
    discountValue: '−5% onlajn',
    discountWithPromo: (promoPercent: number) => `−5% onlajn · −${promoPercent}% promo`,
    yes: 'Uključen',
    no: 'Ne',
    totalWithTax: 'Ukupno sa porezom',
    discountIncluded: 'Uključen popust 5% za onlajn',
    /*
      Stoji umesto iznosa dok nivo pokrića nije izabran. Prazno mesto na tom
      mestu korisnik čita kao grešku, pa se izostanak cene izgovara naglas.
    */
    premiumPending: 'Premija se računa u sledećem koraku.',
    premiumNeedsPlan: 'Izaberite nivo pokrića da vidite premiju.',
    travelerCount: (n: number) => (n === 1 ? '1 putnik' : `${n} putnika`),
  },

  /*
    Modali nose samo naslov. Svaki podnaslov je ponavljao ono što telo istog
    modala već kaže, i to bliže stvari na koju se odnosi: sigurnosna napomena
    stoji uz sama polja kartice (`card.security`), uputstvo za QR uz sam QR
    (`slip.scanHint`), a najava preusmerenja u `redirect.heading`.

    Zaglavlje je uz to `sticky` — svaki red u njemu trajno oduzima visinu lista
    koji se na telefonu već bori sa tastaturom.
  */
  sheet: {
    card: {
      title: 'Plaćanje karticom',
      amountLabel: 'Na naplatu',
      number: 'Broj kartice',
      numberPlaceholder: '0000 0000 0000 0000',
      expiry: 'Važi do',
      expiryPlaceholder: 'MM/GG',
      cvv: 'CVV',
      cvvPlaceholder: '123',
      holder: 'Ime na kartici',
      holderPlaceholder: 'MARKO PETROVIC',
      security: 'Podatke o kartici ne čuvamo. Naplatu obrađuje banka uz 3-D Secure potvrdu.',
      submit: (amount: string) => `Platite ${amount}`,
      close: 'Zatvorite',
    },
    redirect: {
      title: 'Potvrda banke',
      heading: 'Preusmeravamo vas na banku',
      body: 'Banka izdavalac kartice traži 3-D Secure potvrdu. Ne zatvarajte stranicu.',
      steps: ['Provera podataka kartice', 'Veza sa bankom izdavaocem', '3-D Secure potvrda'],
    },
    slip: {
      title: 'Uplatnica',
      header: 'Nalog za uplatu',
      badge: 'IPS QR',
      scanHint: 'Skenirajte u m-banking aplikaciji',
      amountLabel: 'Iznos',
      note: 'Polisa se izdaje po evidentiranoj uplati, obično isti radni dan. Potvrdu vam šaljemo na e-mail.',
      download: 'Preuzmite uplatnicu (PDF)',
      email: 'Pošaljite mi na e-mail',
      payer: 'Platilac',
      payerFallback: 'Ime i prezime',
      purpose: 'Svrha uplate',
      purposeValue: (plan: string) => `Putno osiguranje ${plan}`,
      recipient: 'Primalac',
      recipientValue: 'Osiguravajuće društvo a.d.o.',
      account: 'Račun primaoca',
      accountValue: '160-0000000123456-78',
      reference: 'Model i poziv na broj',
      code: 'Šifra plaćanja · valuta',
      codeValue: '221 · RSD',
    },
  },

  done: {
    title: 'Osigurani ste.',
    body: (email: string) => `Polisa je poslata na ${email}. Stiže i u vaš profil u aplikaciji.`,
    emailFallback: 'vaš mejl',
    policyLabel: 'Polisa putnog osiguranja',
    active: 'Aktivna',
    insured: 'Osiguranik',
    insuredFallback: 'Putnik',
    period: 'Period',
    zoneAndTravelers: 'Zona i putnici',
    scanHint: 'Skenirajte za asistenciju 24/7',
    downloadPdf: 'Preuzmite polisu (PDF)',
    saveToWallet: 'Sačuvajte u novčanik',
    newPolicy: 'Nova polisa',
  },
} as const

export type Messages = typeof messages
