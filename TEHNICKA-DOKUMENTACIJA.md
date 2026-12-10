# Tehnička dokumentacija — Putno osiguranje

Čarobnjak za kupovinu putnog osiguranja. **Demo koji priprema zamenu postojeće
aplikacije** — nije prototip za bacanje, nego osnova sa koje tim nastavlja ako
poslovna strana prihvati tok i dizajn.

Ovaj dokument objašnjava **kako je napravljen i zašto tako**.
Prateći dokumenti:

| Fajl | Čemu služi |
|---|---|
| `README.md` | brzi ulaz: gde je šta, recepti za česte izmene |
| `CLAUDE.md` | pravila rada u repou — konvencije, zamke, obavezne provere |
| **ovaj fajl** | arhitektura, odluke i njihova obrazloženja |

---

## 1. Kratak pregled

| | |
|---|---|
| Tehnologije | React 19, TypeScript, Vite, Material UI v9 |
| Forme i validacija | React Hook Form + Zod |
| Stanje | `useReducer` + Context (Redux Toolkit planiran) |
| Testovi | Vitest + Testing Library — **136 testova**, ~5s |
| Veličina | ~10.400 linija, 279 kB gzip |
| Način isporuke | samostalna aplikacija **i** micro frontend u `iframe`-u |

Tok ima četiri koraka: *Osnovni podaci → Obračun premije → Podaci o osiguraniku
→ Plaćanje*, plus završni ekran sa izdatom polisom.

---

## 2. Struktura projekta

Tri sloja, sa **jednosmernim** zavisnostima:

```
features/  ──uvozi──▶  shared/  ──uvozi──▶  domain/
```

`domain/` je najdublji i ne zna ni za šta iznad sebe. `shared/` i `domain/`
**nikad** ne uvoze iz `features/`. Provera je jedna komanda:

```bash
grep -rn "from '@/features" src/shared/ src/domain/    # mora biti prazno
```

### `src/domain/` — poslovna pravila

Čist TypeScript, **nijedan React import**. Ovo je deo koji preživljava
prepisivanje UI-ja i koji ide netaknut u pravu aplikaciju.

| Fajl | Šta radi | Zašto je izdvojen |
|---|---|---|
| `pricing.ts` | tarifnik, obračun ponude, promo kodovi | cena je jedina stvar koja **mora** biti tačna; testira se bez pokretanja ijednog ekrana |
| `validation.ts` | JMBG (mod-11), telefon, e-mail | pravila, ne poruke — poruke su u `messages.ts` |
| `schemas/holder.ts` | Zod šema podataka ugovarača | jedini izvor **i tipa i pravila** |
| `schemas/card.ts` | Zod šema platne kartice | isto |
| `schemas/oneOf.ts` | Zod provera iz postojećeg spiska vrednosti | da se `ZONES`, `AGE_BANDS`… ne prepisuju u šemu |
| `dates.ts` | datumi, srpsko formatiranje | jedno mesto za `date-fns` i lokalizaciju |
| `countries.ts` | šifarnik zemalja i zona | u produkciji ga zamenjuje servis |
| `addresses.ts` | PTT kaskada grad → opština → ulica + `nextAddress()` | pravilo „izbor grada poništava ulicu" mora biti testirano |
| `money.ts` | novac kao **ceo broj dinara** | zaokruživanje po stavkama nije davalo tačan zbir |
| `card.ts` | Luhn, izdavalac, format broja | |
| `text.ts` | poravnavanje za pretragu bez dijakritika | „nemacka" pogađa „Nemačka" |
| `types.ts` | zajednički tipovi i spiskovi vrednosti | |

### `src/features/` — funkcionalnosti

```
offer/                    sastavljanje ponude (čarobnjak)
  OfferWizard.tsx           sklapa korake, zaglavlje, sažetak, podnožje
  WizardHeader.tsx          zaglavlje sa trakom koraka (mobilno + desktop)
  SummaryAside.tsx          bočni sažetak „Vaše osiguranje"
  StickyFooterCta.tsx       lepljiva akcija na telefonu
  CoverageCalendar.tsx      bojenje dana pokrića u kalendaru
  summary.ts                redovi sažetka (deljeni sa ekranom plaćanja)
  useWizardNavigation.ts    JEDINA kapija za prolaz između koraka
  useQuote.ts               traženje premije od servisa (za sada odglumljeno)
  useFocusOnReject.ts       odvođenje korisnika do polja koje blokira
  stepGate.ts               način da ekran javi čarobnjaku svoju proveru
  state/
    offerReducer.ts           stanje čarobnjaka i sva pravila prelaza
    OfferProvider.ts          context + izvedene vrednosti + trajno čuvanje
    persistence.ts            upis/čitanje iz localStorage
    restorableOffer.ts        Zod šema tog zapisa
    steps.ts                  redosled koraka i napredak
  steps/                    po jedan fajl po ekranu i sekciji

payment/                  plaćanje karticom i uplatnicom
  PaymentProvider.ts        granica prema procesoru (interfejs + mock)
  usePaymentFlow.ts         tok plaćanja
  CardForm.tsx              forma za karticu (RHF)
  PaymentSheet.tsx          modal sa zaključanim fokusom
  TransferSlipView.tsx      uplatnica sa QR kodom
  RedirectProgress.tsx      čekanje 3-D Secure potvrde
```

### `src/shared/` — ono što funkcionalnosti dele

```
components/   Dropdown, RadioCard, StepRail, PhoneField, SectionLabel, QrCode
embed/        ugovor sa domaćinom koji nas ugrađuje (vidi poglavlje 7)
theme/        dizajn sistem — tokeni + MUI tema
i18n/         svi korisniku vidljivi tekstovi
```

**Šta ide u `shared/`, a šta ostaje u `features/`?** Provera: *može li druga
funkcionalnost da je upotrebi bez ijedne izmene?*

`SummaryAside`, `WizardHeader` i `CoverageCalendar` zvuče opšte, ali svaka zove
`useOffer()` — ostaju u `features/offer/`. Premeštanje u `shared/` ne bi ništa
učinilo deljivim, samo bi sakrilo gde pripadaju.

---

## 3. Stanje aplikacije

### Dva izvora, po jedan za svoju vrstu ekrana

```
        ┌── čarobnjak (izbori koji menjaju cenu) ──┐
dispatch│  offerReducer → WizardState             │→ cena, sažetak, traka koraka
        └─────────────────────────────────────────┘

        ┌── forma (podaci ugovarača, kartica) ─────┐
        │  React Hook Form + zodResolver           │→ dispatch tek na predaju
        └─────────────────────────────────────────┘
```

**Pravilo:**

| Šta praviš | Čime |
|---|---|
| Zatvorena forma sa tekstualnim poljima koja se predaje kao celina | React Hook Form + Zod |
| Izbor koji uživo menja cenu i sažetak | reducer |

RHF drži stanje forme u sebi. Na prvom koraku i koraku pokrića nisu tekstualna
polja nego radio kartice, preklopna dugmad i kalendar — a sažetak se osvežava
**dok korisnik bira**. RHF bi tamo bio drugi izvor istine bez ijedne koristi.

Obrnuto, kod deset polja koja se predaju zajedno reducer bi tražio ručno
`value`/`onChange` po polju i ručno pomeranje fokusa na grešku.

### `null` znači „nije izabrano"

Najvažnija konvencija u `WizardState`. `plan: null` **nije** isto što
`plan: 'standard'`.

Bez te razlike prikaz ne može da bude iskren — sažetak bi tvrdio „Nivo pokrića:
Standard" na koraku gde to pitanje još nije postavljeno.

Trenutno su `null` (odnosno `''` za trajanje): `startDate`, `days`, `zone`,
`destination`, `tripPurpose`, `plan`.

**Kriterijum koji određuje šta sme da ima podrazumevanu vrednost:**

> Može li korisnik da primeti grešku pre nego što ga zaboli?
>
> Vidi se na ekranu (trajanje → „Pokriće do 25.08.", broj putnika → „1 putnik")
> → podrazumevana vrednost štedi vreme.
>
> Otkriva se **tek pri šteti** (zona, svrha putovanja, nivo pokrića, datum) →
> aplikacija je **ne sme** pretpostaviti.

Pogrešna zona nije nelagodnost nego odbijena šteta, mesecima kasnije, u bolnici
u inostranstvu. Sažeto: **aplikacija ne odlučuje ništa što menja šta je
pokriveno.**

### Trajno čuvanje — kako refresh zna gde smo stali

`OfferProvider` posle svake promene upisuje ponudu u `localStorage`, odloženo
400ms da svaki pritisak tastera ne piše na disk. Pri učitavanju `loadOffer()`
vraća snimak i reducer ga primi kroz `restoreOffer`.

Tri zaštite:

- **`SCHEMA_VERSION`** (trenutno 9) — kad se oblik promeni, stariji zapis se
  odbacuje umesto da se krpi.
- **Snimak ističe posle 7 dana** — stara zona i datum polaska brzo postanu
  netačni.
- **Ne čuva se prvi korak ni završen tok** — nema šta da se nastavi.

⚠️ **Lični podaci se ne čuvaju nigde.** Ime, e-mail, telefon, adresa i JMBG nisu
u snimku. Prototip ih je upisivao u čistom tekstu, što je pravni rizik, a ne
samo tehnički propust. Pokriveno testom.

---

## 4. Validacija

**Sve provere su Zod šeme**, bez obzira na to koji od dva izvora stanja se
koristi.

### Šema opisuje oblik, `domain/` drži pravila

Šema **ne prepisuje** poslovna pravila. Kontrolna cifra JMBG-a, normalizacija
telefona i kalendarski datum ostaju čiste funkcije u `domain/validation.ts`, a
šema ih poziva kroz `.refine()` / `.superRefine()`:

```ts
phone: z.string().refine(isValidPhone, t.phoneRequired)
```

Tako mod-11 nije prepisan u Zod, testira se bez šeme, a šema ostaje čitljiva.

### Tipovi se izvode iz šeme

```ts
export type HolderDetails = z.infer<typeof holderSchema>
```

Ranije su tip i provera bili odvojeni, pa ništa nije primoravalo polje i njegovo
pravilo da postoje zajedno — dodavanje državljanstva je moglo proći bez pravila
i ništa ne bi puklo.

### Kada se greška vidi

Dva odvojena pojma, i to je najvažniji deo modela:

| | |
|---|---|
| Da li je nešto neispravno | računa se stalno |
| Da li se **prikazuje** | tek posle pokušaja da se ide dalje |

Zato korak nikad ne pocrveni unapred, a crveno nestaje čim se polje popravi.

⚠️ **Zamka:** `setValue()` iz RHF-a **ne pokreće ponovnu proveru.** Kaskada
adrese upisuje četiri polja odjednom, pa mora izričito
`{ shouldValidate: isSubmitted }` — inače poruka „Izaberite grad" ostane ispod
polja i kad je grad izabran.

### Kada korak ne pušta dalje

Kapija je uvek `useWizardNavigation.goNext`:

- Koraci čije stanje drži reducer → čita `WizardState`.
- Korak sa formom → poziva **kapiju koju je ekran registrovao** (`stepGate.ts`),
  jer stanje forme nije u `WizardState`.

Odbijen pokušaj radi tri stvari:

1. pali prikaz grešaka,
2. uvećava `rejectedAttempts` → dugme podrhtava,
3. **odvodi korisnika do problema** — skrol i fokus na prvo neispravno polje
   (`useFocusOnReject`).

Treća tačka je razlog zašto **toast nije potreban**: toast bi rekao da nešto nije
u redu, ali ne bi odveo tamo — a sam se skloni, pa ne može da nosi grešku koja
blokira.

---

## 5. Cena i budući servis

`offer(input)` u `domain/pricing.ts` je **čista funkcija** i zove se na **jednom
mestu** — u `useMemo` unutar `OfferProvider`. To je šav kroz koji ulazi pravi
servis.

`useQuote.ts` već postoji i glumi poziv kašnjenjem od 900ms, tako da demo
prikazuje stvarni tok: dugme „Izračunajte premiju" se zaključa i prikazuje
vrtešku. Zahtev u toku se pamti u `ref`-u, pa dvostruki klik ne šalje dva
zahteva.

### Šta se dogovara sa backendom

| | |
|---|---|
| Cena koja se **naplaćuje** | mora doći sa servera; klijentska je informativna |
| Zahtev | bez stanja i ponovljiv, ne „jedan poziv po ekranu" |
| Odgovor | **obe varijante** (Standard i Premium) u jednom pozivu |
| Sadrži | `quoteId`, `tariffVersion`, `validUntil`, razradu **sa šiframa** |
| Naplata šalje | **`quoteId`, ne iznos** |
| Destinacija | **zemlja, ne zona** — zona je klasifikacija osiguravača |
| Otkaz putovanja | drugi poziv; zavisi od cene aranžmana sa drugog koraka |

**Anti-korupcioni sloj.** Postojeći backend se neće menjati i loše je napisan.
Ako Redux stanje bude njegovog oblika, ta struktura ulazi u svaki ekran i ostaje
godinama. Zato:

```
WizardState  ──toStepPayload()──▶  {oblik koji BE traži}
WizardState  ◀──fromStepResponse()── {oblik koji BE vraća}
```

Ta dva mapera su jedini fajlovi koji smeju da znaju kako BE izgleda. Testabilni
su bez UI-ja, a kad se BE zameni, menja se jedan fajl.

**Posledica koju treba pokriti:** povratak na prvi korak i izmena podataka čini
prethodnu premiju netačnom. Ponuda se tada mora poništiti, isto kao što se cena
ne prikazuje dok paket nije izabran.

---

## 6. Dizajn sistem

Tema u `shared/theme/` potpuno potiskuje Material podrazumevane vrednosti.

- **Cela tipografska skala je u temi.** Ako treba veličina koje nema kao
  varijanta — dopuni temu, ne dopisuj `fontSize` u `sx`. Ranije je 32 mesta
  gazilo temu sirovim brojevima, pa skala nije značila ništa.
- **Oznaka grupe iznad, lebdeća oznaka u polju.** Polja nose oznaku u sebi
  koja se na fokus penje na okvir; `SectionLabel` (rečenični oblik, bez verzala)
  ostaje za naslove grupa.
- **Ikonice samo kao znak kategorije** (ko putuje), nikad uz polja i dugmad.
- **Stanje se nikad ne saopštava samo bojom** (WCAG 1.4.1) — završen korak nosi
  kvačicu, izabrana kartica nosi oznaku „Izabrano".
- **Jedan hover u celoj aplikaciji** — isti topli nagoveštaj svuda.
- **Akcenat je jedan token**, a `tint` vrednosti su `color-mix()` izrazi izvedeni
  iz njega. Promena akcenta povlači ceo sistem — osnova za brendiranje po
  bankama.

⚠️ **Za brendiranje:** naš akcenat je tamnocrvena i prolazi kao boja teksta.
Narandžasta (Intesa) neće — pada kontrast po WCAG AA. Brend konfiguracija zato
mora da **izvodi** boju teksta i da je proverava, a ne da prima proizvoljan hex.
I ne primati CSS od domaćina — samo ograničen skup tokena.

---

## 7. `protocol.ts` — zašto postoji i zašto je najvažniji ugovor

Aplikacija se učitava u **četiri okruženja** kao `iframe` ili `WebView`:

| Domaćin | Ko ga radi |
|---|---|
| WebShop | druga firma |
| eVP (portal za banke) | druga aplikacija |
| Webis (alat za agente) | interno |
| mobilna aplikacija (iOS/Android) | interno, `WebView` |

Kada se aplikacija učita unutar **tuđeg domena**, browser postavlja potpunu
izolaciju: njihov JavaScript ne može da dodirne naš DOM, ne delimo promenljive,
kolačiće ni `localStorage`. Jedini legalan prolaz je `postMessage`, koji **ne
deli objekat nego šalje kopiju** preko granice.

`protocol.ts` je pisani ugovor tog kanala.

### Poruke

```
mi → domaćin:  ready       spreman sam, evo verzije protokola
               resize      visina sadržaja (iframe ne ume sam)
               completed   polisa izdata, evo broja
               navigate    otvori ovo u top prozoru (3-D Secure)

domaćin → mi:  init        podešavanja (akcenat, prefill; ubuduće token)
```

### Tri stvari koje ga čine bezbednim

1. **`targetOrigin` pri slanju** — browser isporuči samo ako se domen poklapa.
   `'*'` znači „isporuči kome god da je tamo". Postavlja se preko
   `VITE_EMBED_ORIGINS`; **bez toga bi broj polise bio čitljiv bilo kom sajtu
   koji nas ugradi.**
2. **`event.origin` pri prijemu** — svako ko nas ugradi može da nam pošalje
   poruku; provera je jedino što razlikuje domaćina od napadača.
3. **Prefiks `putno-osiguranje:`** — domaćin ima i svoj `postMessage` saobraćaj
   (analitika, četovi, SDK-ovi za plaćanje). Bez prefiksa bismo hvatali tuđe
   poruke, a oni naše.

### Zašto je to najvažniji ugovor u projektu

Domaćina je četiri, jednog radi druga firma, a banke se dodaju. **Oni se ne
ažuriraju kad i mi.** `EMBED_PROTOCOL_VERSION` postoji, ali mu treba i pravilo:
samo dodavanje polja, nikad preimenovanje, uz objavljen prozor kompatibilnosti.
Prva promena imena poruke sruši webshop druge firme — a saznaje se od njihovog
klijenta.

### Rešeno u ovom kodu

| | |
|---|---|
| Visina | `ResizeObserver` javlja visinu; `100dvh` je isključen kad smo ugrađeni (inače se okvir uvećava u krug) |
| Sigurne zone | `viewport-fit=cover` + `env(safe-area-inset-bottom)` na lepljivom podnožju |
| Tuđe poruke | prefiks u nazivu svake poruke |

### Otvoreno

- **Autentikacija nije rađena.** Token mora stizati kroz `init`, **nikad kroz
  URL** — URL završi u istoriji, u `Referer` zaglavlju i **u našim access
  logovima**. Ako domaćini ipak šalju kroz URL: pročitati jednom pri pokretanju,
  odmah očistiti (`history.replaceState`), držati u memoriji, maskirati u
  logovima. Najbolje rešenje je jednokratan token koji se odmah zamenjuje.
- **Mobilna app šalje dva tokena.** To ne sme da procuri u aplikaciju —
  protokol nosi neprozirnu vreću, jedan adapter je pretvara u zaglavlja.
- **`ready` se šalje samo jednom.** Ako domaćin još nije zakačio slušač, poruka
  je izgubljena i `init` nikad ne stigne. Treba ponavljati dok ne stigne odgovor.
- **3-D Secure ne radi u `iframe`-u** (banke šalju `X-Frame-Options`) — otud
  `navigate` poruka; mock je još ne koristi.
- **`localStorage` je u `iframe`-u particionisan** — nastavak nedovršene ponude
  kod nekih domaćina prosto neće raditi. Kod to podnosi bez pada.

---

## 8. Paketi

### Šta koristimo i zašto

| Paket | Zašto baš on |
|---|---|
| **React 19** + **TypeScript** | |
| **Vite** | brz razvojni server, `tsc -b` u build koraku |
| **Material UI v9** | zbog **ponašanja i pristupačnosti**, ne izgleda — zaključavanje fokusa, ARIA uloge, tastatura. Izgled u potpunosti dolazi iz naše teme |
| **@mui/x-date-pickers** | kalendar sa tastaturom, lokalizacijom i ARIA oznakama; ručno pisan nije imao ništa od toga |
| **React Hook Form** | forme koje se predaju kao celina |
| **Zod** + **@hookform/resolvers** | jedan izvor za tip i pravila |
| **date-fns** | tree-shakeable, srpska lokalizacija |
| **lucide-react** | ikone kao komponente |
| **@fontsource-variable/inter** | font se self-hostuje — bez poziva ka Google Fonts (i bez pristanka za obradu podataka) |

Testovi: **Vitest**, **Testing Library**, **jsdom**.
Alati: **oxlint**, **Prettier**.

### Šta planiramo

| Paket | Zašto | Kada |
|---|---|---|
| **Redux Toolkit** | tim ga koristi; `offerReducer` je već čist reducer sa testovima, pa je prelazak uglavnom preimenovanje | posle odobrenja |
| **RTK Query** | `quote` je asinhron, sa keširanjem po ulazu i otkazivanjem zastarelih odgovora — to je tačno njegov posao | uz pravi servis |

**Podela na slice-ove ide po životnom veku, ne po ekranima:**

| Slice | Menja se | Vlasnik |
|---|---|---|
| `offer` | stalno | korisnik |
| `session` | jednom, kroz `init` | domaćin (token, boja, prefill) |
| `quote` | asinhrono | server |
| `payment` | zaseban tok | procesor |
| `policy` | na kraju | server |

⚠️ **Ne cepati stanje čarobnjaka po ekranima.** Pravila su unakrsna
(`setTripType` menja `days`, kaskada adrese, `plan: null`) — podeljeno stanje bi
ih pretvorilo u `extraReducers` na četiri strane. Jedan `offer` slice, ili
nijedan.

---

## 9. Prakse

### Testovi

Proverava se **ono što korisnik vidi i što čitač ekrana čuje** — `getByRole`,
`getByLabelText`, `toHaveAccessibleDescription`. Ne CSS klase, ne unutrašnje
stanje. Oznake se čitaju iz `messages`, nikad se ne kucaju u testu.

Najvredniji su `domain/` testovi: brzi su i preživeće prepisivanje UI-ja.

**Novi test se proverava tako što se namerno pokvari kod** — ako i tada prolazi,
ne meri ono što misliš.

### Komentari

Komentar objašnjava **zašto**, nikad **šta**. Najvredniji su oni koji imenuju
grešku koju sprečavaju:

```ts
// `minmax(0, 1fr)`, ne `1fr`: podrazumevani minimum kolone je širina sadržaja,
// pa bi duži natpis razvukao svoju kolonu i pomerio krugove iz rasporeda.
```

Ako komentar prepričava kod — briše se. Ako objašnjava odluku koju bi neko sutra
„popravio" nazad — obavezan je.

### Tekstovi

Nijedan korisniku vidljiv tekst ne stoji u JSX-u — sve je u
`shared/i18n/messages.ts`. Nije uvedena i18n biblioteka jer je za sada potrebna
samo latinica, ali pošto nijedan tekst nije u komponentama, dodavanje ćirilice
ili engleskog svodi se na drugi objekat istog oblika.

Obraćanje je na **„vi"** — ovo je osiguranje, ne aplikacija za dostavu.

### Pristupačnost

Nije naknadna provera nego uslov: prave radio grupe i checkbox-ovi umesto
`<button>` sa nacrtanim kružićem, zaključan fokus u modalima, poruke vezane
preko `aria-describedby`, stanje nikad samo bojom, dodirne mete od 44px.

### Obavezne provere pre isporuke

```bash
npm run typecheck && npm test && npm run build
```

⚠️ **`npx tsc --noEmit` ne proverava ništa** — koreni `tsconfig.json` je
`{"files": [], "references": [...]}`, pa gola komanda prođe kroz prazan projekat
i lažno uspe. Uvek `npm run typecheck`.

---

## 10. Pre produkcije

| Stavka | Stanje |
|---|---|
| Tarifnik i koeficijenti | označeni `TODO`, čekaju potvrdu osiguravača |
| Šifarnik država | 55 zemalja u kodu, pisan kao spisak **destinacija** — za državljanstvo treba pravi šifarnik |
| Promo kodovi | u kodu, čitljivi iz bundle-a; proverava ih servis |
| Podaci o kartici | `MockPaymentProvider` ih prima samo da bi demo radio. **PCI-DSS traži hosted fields procesora ili preusmerenje na banku** |
| IPS QR | `QrCode` crta ukrasnu mrežu, ne čitljiv kod — potreban NBS format |
| Mapa adrese | namerno dekorativna |
| Autentikacija | nije rađena (vidi poglavlje 7) |
| Veličina paketa | 279 kB gzip; `@mui/x-date-pickers`, `CardForm` i ekrani plaćanja su kandidati za `React.lazy` |
| Naziv koraka | kod kaže `holder` (ugovarač), UI kaže „osiguranik" — kod porodične polise to nisu iste osobe |
