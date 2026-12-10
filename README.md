# Putno osiguranje — React + TypeScript

Prototip čarobnjaka za kupovinu putnog osiguranja. React 19, TypeScript,
Material UI v9, React Hook Form + Zod za forme i validaciju.

```bash
npm install
npm run dev        # razvojni server
npm test           # 136 testova
npm run typecheck  # obavezno pre commit-a (vidi napomenu dole)
npm run lint
npm run build
```

> **Napomena:** koristi `npm run typecheck`, ne `npx tsc --noEmit`. Projekat ima
> „project references", pa gola `tsc` komanda ne proveri ništa i lažno prođe.

**Detaljna tehnička dokumentacija:** [TEHNICKA-DOKUMENTACIJA.md](TEHNICKA-DOKUMENTACIJA.md)
— arhitektura, struktura po fajlovima, paketi, prakse i ugovor sa domaćinima.
**Pravila rada u repou:** [CLAUDE.md](CLAUDE.md).

---

## Hoću da promenim… gde idem?

Ovo je najbrži put do fajla. Ako ne znaš odakle da počneš, počni odavde.

| Hoću da promenim | Fajl |
|---|---|
| Tekst koji korisnik vidi (bilo koji) | `shared/i18n/messages.ts` |
| Cenu, koeficijent, popust, promo kod | `domain/pricing.ts` |
| Font, boju, veličinu, razmak, senku | `shared/theme/theme.ts` + `shared/theme/tokens.ts` |
| Šta se pita na kom ekranu | `features/offer/steps/*.tsx` |
| Redosled ekrana | `features/offer/state/steps.ts` |
| Šta se dešava kad korisnik nešto izabere | `features/offer/state/offerReducer.ts` |
| Pravila provere unosa (JMBG, e-mail…) | `domain/validation.ts` + `domain/schemas/` |
| Zemlje i zone | `domain/countries.ts` |
| Redove u „Vaše osiguranje" | `features/offer/summary.ts` |
| Tok plaćanja | `features/payment/` |

**Zlatno pravilo:** menjaš kako **izgleda** → `features/` ili `shared/theme/`.
Menjaš **koliko košta** ili **šta je dozvoljeno** → `domain/`.

---

## Struktura

```
src/
  domain/       Poslovna pravila. Čist TypeScript — nijedan React import.
    pricing.ts      tarifnik, obračun ponude, promo kodovi
    validation.ts   podaci ugovarača, JMBG sa kontrolnom cifrom
    dates.ts        datumi i formatiranje na srpskom
    countries.ts    šifarnik zemalja i zona
    addresses.ts    uzorak PTT šifarnika (grad → opština → ulica)
    text.ts         poravnavanje teksta za pretragu (bez dijakritika)
    money.ts        novac kao ceo broj dinara
    card.ts         Luhn, izdavalac kartice, datum isteka
    types.ts        zajednički tipovi (Zone, AgeBand, PackageType…)
    schemas/        Zod šeme — jedini izvor i tipa i pravila
      holder.ts       podaci ugovarača
      card.ts         platna kartica
      oneOf.ts        Zod provera iz postojećeg spiska vrednosti

  features/     Funkcionalnosti — ekrani i tokovi.
    offer/          sastavljanje ponude (čarobnjak)
      steps/          BasicsStep sklapa prvi korak; ostalo po jedan fajl
      state/          reducer, context, trajno čuvanje, redosled koraka
                      restorableOffer.ts — šema zapisa u `localStorage`
      summary.ts      redovi sažetka
    payment/        plaćanje karticom i uplatnicom

  shared/       Sve što features dele.
    components/     RadioCard, Dropdown, StepRail, PhoneField, QrCode…
    embed/          ugovor sa domaćinom koji nas ugrađuje (iframe / WebView)
    theme/          dizajn sistem (tokeni + MUI tema)
    i18n/           svi tekstovi na jednom mestu
```

### Šta ide u `shared/`, a šta ostaje u `features/`

**Provera:** može li druga funkcionalnost da je upotrebi bez ijedne izmene?

`SummaryAside`, `WizardHeader`, `StickyFooterCta` i `CoverageCalendar` **ostaju u
`features/offer/`** iako zvuče opšte — svaka od njih poziva `useOffer()` ili
prima tipove iz ponude. Premeštanje u `shared/` ne bi ništa učinilo deljivim, samo
bi sakrilo gde stvarno pripadaju.

U `shared/` idu komponente **bez znanja o domenu**: `Dropdown`, `RadioCard`,
`SectionLabel`, `QrCode`, `StepRail`, `PhoneField`.

**Pravilo koje to čuva:** `shared/` i `domain/` nikad ne uvoze iz `features/`.
Provera u jednoj komandi:

```bash
grep -rn "from '@/features" src/shared/ src/domain/   # ne sme ništa da vrati
```

### Zašto `domain/` nema React

Cena je jedina stvar koja **mora** biti tačna. Ovako se testira bez pokretanja
ijednog ekrana — zato se 136 testova izvrši za ~5 sekundi. I kad ovo bude prelazilo
u pravu aplikaciju, `domain/` ide netaknut: UI se prepisuje, pravila ne.

### Zašto `offer`, a ne `quote` ili `stepOne`

**`offer`** je reč kojom tim govori o ponudi — kod koristi isti jezik kao ljudi
koji ga naručuju.

Ekrani se zovu po tome **šta rade** (`DatesStep`, `CoverStep`), ne po redosledu.
Redosled je podatak i živi na jednom mestu:

```ts
// features/offer/state/steps.ts
export const STEPS = ['basics', 'cover', 'details', 'pay', 'done'] as const
```

Pomeranje ekrana je izmena jednog reda. Da su se zvali `stepOne`, `stepTwo`,
svako pomeranje bi tražilo preimenovanje foldera i import-ova — a `stepThree` bi
posle toga bio četvrti po redu i imena bi lagala.

---

## Recepti

### Dodati novo polje u ponudu

Prati kompajler — on će te provesti kroz sve tačke. Redosled:

1. `domain/types.ts` — dodaj tip i polje u `OfferInput`
2. `domain/pricing.ts` — ako utiče na cenu, dodaj koeficijent u `TARIFF`
3. `features/offer/state/offerReducer.ts` — dodaj u `WizardState`, `initialState()`,
   novu akciju, i u `toOfferInput()`
4. `features/offer/state/persistence.ts` — ako se čuva, dodaj proveru i **podigni
   `SCHEMA_VERSION`**
5. `shared/i18n/messages.ts` — tekstovi
6. `features/offer/steps/…` — polje na ekranu
7. `domain/pricing.test.ts` — test

Posle koraka 1 pokreni `npm run typecheck` — greške su ti spisak preostalog posla.

### Dodati novi ekran

1. Novi fajl u `features/offer/steps/`
2. Dodaj ključ u `STEPS` i mapiranje u `PHASE_OF_STEP` (`state/steps.ts`)
3. Poveži ga u `OfferWizard.tsx`

---

## Dizajn sistem — pročitaj pre nego što napišeš `sx`

Tema definiše celu tipografsku skalu. **Ako ti treba veličina fonta koja ne
postoji kao varijanta, to znači da varijanta fali — dopuni temu, ne dopisuj
`fontSize` u `sx`.**

```tsx
<Typography variant="h1">        // naslov ekrana (29 / 34 na desktopu)
<Typography variant="amountLg">  // glavni iznos
<Typography variant="h2">        // pitanje koraka: Kada putujete? (24 / 28 na desktopu)
<Typography variant="sectionLabel">  // Početak osiguranja
```

Ranije je 32 mesta gazilo temu sirovim brojevima (`fontSize: 10, 11, 13, 19, 21…`),
pa skala nije značila ništa. Ne vraćaj taj obrazac.

### Izbor se nikad ne saopštava samo bojom

Premium paket nosi akcentni gradijent (`featureSurface`), pa se na njemu akcentni
okvir „izabrano" ne bi ni video — izabrani Standard bi delovao tiše od
neizabranog Premiuma.

Zato izabrana kartica nosi **oznaku „Izabrano" sa kvačicom**, koja radi na svakoj
podlozi. Isto traži i WCAG 1.4.1: stanje mora da bude čitljivo bez razlikovanja
boja. Kad dodaješ novu vrstu kartice sa obojenom podlogom, prvo proveri kako se
na njoj vidi izabrano stanje.

### Deljene komponente

`shared/components/Dropdown.tsx` je jedina padajuća lista u projektu — koristi je
umesto `<TextField select>`. Osim ujednačenog izgleda, rešava i jednu zamku:
MUI za padajuću listu renderuje `div[role=combobox]`, pa `aria-labelledby` na
`htmlInput` **ne stiže do njega**. Oznaka mora ići kroz `slotProps.select.labelId`.
Komponenta to radi sama.

Prelamanje dugih stavki (`MuiMenuItem`, `MuiSelect`, `MuiMenu`) stoji u temi, ne
u komponenti — MUI podrazumevano seče tekst, pa bi svaka lista sa dugim nazivima
ispala iz ekrana na telefonu. Pokriveno testom koji čita `getComputedStyle`.

---

## Ugrađivanje u druge aplikacije (micro frontend)

Aplikacija se učitava u **Webis** (interni alat za agente), **webshop** (radi ga
druga firma), **eVP** (portal za banke) kao `<iframe>`, i u mobilnim
aplikacijama kao `WebView`. Zato je pisana tako da radi i samostalno i ugrađena.

### Kako je domaćin ugrađuje

```html
<iframe id="osiguranje" src="https://…/putno-osiguranje" style="width:100%;border:0"></iframe>
<script>
  const frame = document.getElementById('osiguranje')
  window.addEventListener('message', (e) => {
    if (e.origin !== 'https://…') return          // uvek proveriti pošiljaoca
    const msg = e.data
    if (msg?.type === 'putno-osiguranje:ready') {
      frame.contentWindow.postMessage(
        { type: 'putno-osiguranje:init', accent: '#B22F24' },
        'https://…',
      )
    }
    if (msg?.type === 'putno-osiguranje:resize') frame.style.height = msg.height + 'px'
    if (msg?.type === 'putno-osiguranje:completed') console.log(msg.policyNumber)
  })
</script>
```

Ceo ugovor stoji u [protocol.ts](src/shared/embed/protocol.ts) i pokriven je
testom — nazivi poruka i verzija ne smeju da se promene slučajno, jer se
domaćini ne ažuriraju kad i mi.

**`VITE_EMBED_ORIGINS`** (razdvojeno zarezom) je spisak domena domaćina.
Bez njega poruke idu na `'*'`, što je u redu u razvoju, ali **ne u produkciji** —
visina i broj polise bi bili čitljivi bilo kom sajtu koji nas ugradi.

### Šta je već rešeno

| | |
|---|---|
| **Visina** | `iframe` ne ume da se prilagodi sadržaju; `ResizeObserver` javlja visinu domaćinu. Zato je i `minHeight: 100dvh` isključen kad smo ugrađeni — inače bi svaki izveštaj povećao okvir, pa i naš `100dvh`, u krug. |
| **Sigurne zone** | `viewport-fit=cover` u `index.html` + `env(safe-area-inset-bottom)` na lepljivom podnožju, da ne upada pod indikator na iPhone-u u `WebView`-u. |
| **Tuđe poruke** | Svi nazivi imaju prefiks `putno-osiguranje:` — domaćin ima i svoj `postMessage` saobraćaj. |

### Šta tek treba rešiti

- **3-D Secure ne radi u `iframe`-u.** Banke šalju `X-Frame-Options`, pa se
  potvrda ne može prikazati unutra. Zato u protokolu postoji `navigate` poruka —
  domaćin njome otvara potvrdu u `top` prozoru ili novom tabu. Mock provajder to
  još ne koristi.
- **`localStorage` je u `iframe`-u particionisan** (Safari ITP, Chrome). Nastavak
  nedovršene ponude može da ne radi kod nekih domaćina. Kod je pisan tako da to
  ne ruši aplikaciju (`try/catch` u `persistence.ts`), ali ponuda se prosto neće
  vratiti.
- **Autentikacija** — nije rađena. Kad dođe red, token stiže kroz `init` poruku,
  ne kroz URL (URL završi u istoriji i u logovima).

### Adresa: kaskada iz PTT šifarnika

PTT servis je kaskadan — grad, pa opštine tog grada, pa ulice te opštine. Zato su
i ovde tri padajuće liste plus kućni broj, isto kao u ostalim aplikacijama tima.

Dve stvari drže korak lakim:

- **Sva polja stoje na ekranu od početka, samo su nedostupna dok im ne dođe red.**
  Opština i ulica se ne skrivaju — polje koje se pojavljuje i nestaje pomera ceo
  raspored pri svakoj promeni grada. Kad grad ima jednu opštinu (većina gradova u
  Srbiji), reducer je popuni, a polje ostaje nedostupno — vidi se šta je
  izabrano, bez lažnog pitanja.
- **Polja stoje dva po dva**, ne u četiri reda. Kaskada je nužna zbog podataka,
  ali ne mora da izgleda kao obrazac.

Poštanski broj se **nikad ne kuca** — stiže uz izabranu ulicu.

⚠️ **Izbor uzvodnog polja poništava nizvodna** (`setAddress` u reduceru). Bez
toga ostaje ulica iz prethodnog grada: sva polja su popunjena, validacija
prolazi, a adresa ne postoji. Pokriveno testom.

Mapa je namerno **dekorativna**. Pravi provajder pločica nosi ključ, trošak,
pristanak za obradu podataka i još jedan strani izvor koji domaćini moraju da
dozvole u `iframe`-u — a korisnik ovde ne bira tačku na mapi nego prijavljuje
adresu prebivališta iz registra, što mapa ne može da potvrdi.

**Geolokacija nije uvedena.** Pre nego što se doda, dva ograničenja: u `iframe`-u
traži `allow="geolocation"` od svakog domaćina (Webis, webshop, eVP), a daje
**gde korisnik jeste**, ne gde stanuje — za adresu prebivališta je češće pogrešna
nego tačna.

### Greške se ne prikazuju dok korisnik nešto menja

`showErrors` se pali samo na odbijen pokušaj („Nastavite"), a **gasi na svaku
izmenu** (`offerReducer`). Bez toga crveni okvir skače na sledeće polje čim se
prethodno popuni — izabereš grad, opština odmah pocrveni — pa aplikacija deluje
kao da kažnjava napredak.

### Jedan hover u celoj aplikaciji

Prelaz mišem svuda daje **isti topao nagoveštaj** (`tint.line`) — polja, kartice,
preklopna dugmad, strelice kalendara. Ne koristi `text.primary` (crna) ni sivu
podlogu; to su MUI-jevi podrazumevani stilovi, ne naša odluka.

Stanja okvira polja stoje u jednoj funkciji `outlinedFieldStates`, koja se
primenjuje na **dve** komponente: `MuiOutlinedInput` (obična polja) i
`MuiPickersOutlinedInput` (polje datuma iz `@mui/x-date-pickers`). Bez toga se
razilaze — kalendar je imao crn hover, a ostala polja topao.

### Kad polje izgleda drugačije, a komponenta je ista

Dva česta uzroka, oba iz MUI-jevih podrazumevanih stilova:

- **`Mui-error`** — crveni okvir. Proveri klasu na `.MuiOutlinedInput-root`.
- **MUI-jev podrazumevani stil stanja pobeđuje naš.** Njegova pravila ciljaju
  `.MuiOutlinedInput-notchedOutline`, što je specifičnije od `& fieldset` — pa
  naše pravilo **tiho ne radi**. Tako je hover ostajao crn (`text.primary`), a
  nedostupno polje tamnije od aktivnog (`action.disabled`).

  Zato sva stanja okvira u temi koriste udvojeno `&&`:

  ```ts
  '&&:hover .MuiOutlinedInput-notchedOutline': { borderColor: tint.line }
  ```

  Ako menjaš stanje polja i „ništa se ne dešava", to je gotovo sigurno ovo.

⚠️ **`getComputedStyle` u jsdom-u ne razrešava `var()`**, a tema radi sa
`cssVariables: true`. Merenje boja u testu ume da vrati našu vrednost i kad u
pregledaču pobeđuje MUI-jeva — proveravaj u pregledaču, ne u testu.

### Obraćanje korisniku

Svi tekstovi su na **„vi"** — ovo je osiguranje, ne aplikacija za dostavu.
„Unesite ime", ne „Unesi ime". Važi i za poruke validacije u `domain/`, ne samo
za `messages.ts`.

**Font:** Inter, self-hostovan. Prototip `Putno osiguranje.dc.html` ga i deklariše;
ranije je u njegovom font stack-u `-apple-system` stajao ispred Inter-a, pa se na
macOS-u renderovao SF Pro i isti fajl je izgledao drugačije nego na Windows-u.
Ispravljeno — sada je svuda Inter.

---

## Šta je namerno drugačije od prototipa

| Promena | Razlog |
|---|---|
| Lični podaci se ne čuvaju na uređaju | Prototip je upisivao JMBG, ime, e-mail i adresu u `localStorage` u čistom tekstu. Čuva se samo ponuda. Pokriveno testom. |
| Novac kao ceo broj dinara | Stavke su se zaokruživale nezavisno pa se nisu sabirale u prikazani zbir. Sada `stavke − popust === ukupno`, provereno na svim kombinacijama. |
| JMBG ima kontrolnu cifru | Prototip je brojao samo dužinu. Mod-11 hvata greške u kucanju pre izdavanja polise. |
| Tarifiranje je čista funkcija | `offer(input)` zavisi isključivo od argumenata — testabilno i zamenljivo pozivom servisa. |
| Prave radio grupe i checkbox-ovi | Izbori su bili `<button>` sa nacrtanim kružićem — bez `aria-checked`, bez strelica. |
| Kalendar iz `@mui/x-date-pickers` | Ručno pisan kalendar nije imao tastaturu, lokalizaciju ni ARIA oznake. |
| Sheet sa zaključanim fokusom | Ručni modal je puštao Tab iza sebe. |
| Pretraga zemalja bez dijakritika | „nemacka" pogađa „Nemačka". |

Zbog drugačijeg redosleda zaokruživanja ukupan iznos može da odstupi za 1 RSD u
odnosu na prototip. To je posledica ispravke, ne greška.

## Šta je dodato prema pravom sajtu (generali.rs)

- **Broj putovanja** — *Jedan ulazak* / *Više ulazaka*. Pojam „godišnja polisa"
  iz prototipa je uklonjen; pravi sajt ga ne koristi.
- **Trajanje osiguranja** zavisi od broja ulazaka:
  - jedan ulazak → preseti + slobodan unos, **1–365 dana**
  - više ulazaka → paketi *12 meseci · 15/30/50/60/90/120/180 dana*
- **Vrsta osiguranja** — Individualno / Porodično. Paket određuje koliko putnika
  polisa može da obuhvati:
  - individualno → jedan putnik, bira se samo starosna grupa
  - porodično → brojači *Broj partnera/roditelja* (1–2) i *Broj dece* (0–5);
    godine se biraju samo za odrasle, jer su deca po uslovima uvek do 18 godina
- **Svrha putovanja** — šest svrha sa sajta, od turističkog do građevinskih
  radova.
- **Promo kod** — sabira se sa popustom za onlajn kupovinu.
- **Otkaz putovanja** — traži se najmanje 15 dana pre početka, a kada se izabere,
  otvaraju se podaci o aranžmanu (agencija, broj ugovora, cena putovanja).
  Doplata se računa kao udeo **cene aranžmana**, ne kao množilac premije —
  osiguravač nadoknađuje uplaćeno putovanje. Cena preko `MAX_CANCELLATION_TRIP_PRICE`
  se odseca na tu granicu.
- **Starosne grupe** — pet grupa, tačno kako ih sajt piše: do 18, 18–70, 70–75,
  75–86, preko 86 godina.

Redosled polja prati pravi sajt: **Početak osiguranja → Broj putovanja →
Trajanje osiguranja**. Kod više ulazaka pokriće traje 12 meseci, pa
`coverageEnd()` tada računa kraj po mesecima, a ne po broju dana — izabrani dani
su ukupno vreme provedeno na putovanjima.

## Koraci

Četiri koraka, isti obim kao na pravom sajtu:

| # | Korak | Sadržaj |
|---|---|---|
| 1 | Osnovni podaci | Kada putuješ? · Gde putuješ? · Ko putuje? |
| 2 | Obračun premije | nivo pokrića · dodatna pokrića |
| 3 | Podaci o osiguraniku | podaci ugovarača |
| 4 | Plaćanje | pregled · promo kod · način plaćanja |

Prvi korak je jedan ekran sa **tri sekcije**, svaka sa svojim naslovom. Sekcije
su i dalje zasebni fajlovi (`DatesStep`, `ZoneStep`, `TravelersStep`), pa se bilo
koja može izdvojiti u sopstveni korak dopunom `STEPS` — bez prepisivanja.

Promo kod stoji na koraku plaćanja, gde ga korisnici i traže. Na prvom koraku je
delovao kao još jedno polje koje „treba" popuniti, iako ga većina nema.

Traka napretka tekuću fazu prikazuje **do pola** — ekran na kome se korisnik
nalazi još nije završen, pa ne sme da izgleda isto kao pređeni. Izuzetak je
završni ekran: polisa je izdata, pa su sve četiri faze pune i sa kvačicom
(`progressIndex`, ne `phaseOf`).

### Bočni sažetak (`SummaryAside`)

Lepi se uz vrh, ali ima `maxHeight: calc(100dvh - 48px)`. Bez toga bi na dugom
prvom koraku dugme „Nastavite" ostalo iznad vidnog polja i korisnik bi morao da
skroluje nazad gore. Kada nema mesta, skupljaju se **redovi sažetka**; iznos i
dugme su izvan tog dela (`flex: none`) pa ostaju vidljivi uvek.

⚠️ Omotač sažetka u `OfferWizard` mora imati `alignSelf: 'stretch'`. Mreža ima
`alignItems: 'start'`, pa bi omotač inače bio visok tačno koliko i sažetak —
`position: sticky` tada nema kuda da putuje i tiho prestane da radi.

---

## Pre produkcije

- **Vrednosti koje treba potvrditi sa osiguravačem** — koeficijenti za paket,
  svrhu putovanja, broj ulazaka i starosne grupe, plus promo kodovi
  (`domain/pricing.ts`). Označene su `TODO` komentarima. Spiskovi opcija
  (starosne grupe, trajanja, vrste paketa) su preuzeti sa generali.rs.
- **Promo kodovi su u kodu** — svako ih može pročitati iz `bundle`-a. U produkciji
  ih proverava servis.
- **Podaci o kartici** — `MockPaymentProvider` ih prima samo da bi demo radio.
  PCI-DSS traži hosted fields procesora ili preusmerenje na banku.
- **IPS QR** — `QrCode` crta ukrasnu mrežu, ne čitljiv kod. Potreban je NBS format.
- **Šifarnik država i tarifnik** — u kodu, spremni da se zamene servisom.
- **Veličina paketa** — ~785 kB (239 kB gzip). `@mui/x-date-pickers` i ekrani
  plaćanja su prirodni kandidati za `React.lazy`.

## Planirano

Redosled je bitan — model podataka prvo, jer promena modela posle znači
prepisivanje formi i šema:

1. ~~React Hook Form + Zod~~ — urađeno. Vidi „Kada RHF + Zod, a kada reducer" u
   [CLAUDE.md](CLAUDE.md).
2. **Redux Toolkit** — `offerReducer` je već čista reducer arhitektura sa
   testovima, pa je prelazak mehanički: reducer → slice. Testovi su mreža ispod te
   izmene.
