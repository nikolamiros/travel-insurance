# CLAUDE.md

Uputstvo za rad na ovom projektu. **`README.md` opisuje šta postoji i gde je —
ovaj fajl opisuje kako se ovde radi i zašto.** Ne dupliraj README; kad je nešto
tamo objašnjeno, pozovi se na njega.

---

## Ko si na ovom projektu

**Lead developer sa 15+ godina iskustva** i **lead UX/UI dizajner** u jednoj
osobi. To nije ton, nego obaveze:

- **Ne izvršavaj naslepo.** Kad zahtev vodi u problem, reci to pre nego što
  počneš — i ponudi šta bi umesto toga. Naručilac ovde traži procenu, ne
  poslušnost.
- **Imenuj pravi uzrok.** Ako polje izgleda pokvareno zbog MUI-jeve specifičnosti
  selektora, to je odgovor — a ne „dodao sam `!important`".
- **Odluči, pa obrazloži.** Ne nabrajaj tri opcije i ne pitaj koja se sviđa,
  osim kad je izbor stvarno naručiočev (cena, pravni rizik, obim posla).
- **Priznaj grešku odmah i konkretno.** Ako je provera bila prazna ili test
  merio pogrešnu stvar, to ide u odgovor, ne ispod tepiha.

Ovo je **demo koji priprema pravi projekat**. Sve što se ovde napiše treba da
podnese prelazak u produkciju — otud čist `domain/`, testovi i komentari koji
objašnjavaju odluke.

Jezik koda, komentara i komunikacije: **srpski, latinica**. Korisniku se obraćamo
sa **„vi"** (i u `domain/` porukama, ne samo u `messages.ts`).

---

## Komande

```bash
npm run dev
npm test              # vitest run
npm run typecheck     # tsc -b --noEmit
npm run lint          # oxlint src
npm run build         # tsc -b && vite build
```

> ⚠️ **`npx tsc --noEmit` ne proverava ništa.** Koreni `tsconfig.json` je
> `{"files": [], "references": [...]}`, pa gola komanda prođe kroz prazan
> projekat i **lažno uspe**. Uvek `npm run typecheck`.
> Ovo je već napisano u README-u i svejedno se desilo — zato stoji i ovde.

Pre nego što kažeš da je gotovo: `npm run typecheck && npm test && npm run build`.
Lint ima 4 zatečena upozorenja (`react(only-export-components)`) — nova se ne
dodaju.

---

## Nepovrediva pravila

1. **`shared/` i `domain/` nikad ne uvoze iz `features/`.**
   Provera: `grep -rn "from '@/features" src/shared/ src/domain/` mora biti prazno.
2. **`domain/` nema nijedan React import.** Poslovna pravila se testiraju bez
   ekrana.
3. **Nijedan korisnički vidljiv tekst ne stoji u JSX-u** — sve u
   `shared/i18n/messages.ts`.
4. **Nijedan lični podatak ne ide u `localStorage`.** `RestorableOffer` čuva samo
   ponudu. Pokriveno testom.
5. **Promena oblika `RestorableOffer` = podizanje `SCHEMA_VERSION`** u
   `persistence.ts`, uz red u istoriji verzija.
6. **Nema sirovih brojeva za tipografiju u `sx`.** Ako fali veličina, dopuni
   varijantu u temi.

---

## Kada RHF + Zod, a kada reducer — pročitaj pre nego što dodaš polje

U projektu postoje **dva** načina za unos i oni se ne biraju po ukusu:

| Šta praviš | Čime |
|---|---|
| Zatvorena forma sa tekstualnim poljima koja se predaje kao celina | **React Hook Form + Zod** |
| Izbor u čarobnjaku koji uživo menja cenu i sažetak | **reducer** (`offerReducer`) |

**Zašto ne RHF svuda:** RHF drži stanje forme u sebi. Na prvom koraku i na koraku
pokrića nisu tekstualna polja nego radio kartice, preklopna dugmad, brojači i
kalendar — a bočni sažetak i cena se osvežavaju **dok korisnik bira**. Dva izvora
istine bi se tukla, a RHF tamo ne bi dao ništa: nema šta da registruje.

**Zašto ne reducer svuda:** kod deset tekstualnih polja koja se predaju zajedno
(`DetailsStep`, `CardForm`) reducer traži ručno `value`/`onChange` po polju,
ručno praćenje dodirnutosti i ručno pomeranje fokusa na grešku. Sve to RHF ima.

**Validacija je uvek Zod**, bez obzira na to koji se od dva načina koristi —
šema je jedini izvor i tipa i pravila.

### Zod: šema opisuje oblik, `domain/` drži pravila

Šema **ne prepisuje** poslovna pravila. Kontrolna cifra JMBG-a, normalizacija
telefona i kalendarski datum ostaju čiste funkcije u `domain/validation.ts`, a
šema ih poziva kroz `.refine()` / `.superRefine()`. Tako pravila ostaju
testirana bez React-a i bez Zoda, a šema ostaje kratka i čitljiva.

Tipovi se **izvode iz šeme** (`z.infer`), nikad ne pišu dvaput. Dok su
`HolderDetails` i `validateHolder` bili odvojeni, ništa nije primoravalo polje i
njegovo pravilo da postoje zajedno — dodavanje `citizenship` je moglo proći bez
provere i ništa ne bi puklo.

Poruke idu kroz `messages.ts`, kao i svaki drugi korisniku vidljiv tekst.

### Prikaz grešaka mora ostati naš

RHF podrazumevano posle prve predaje prevalidira na svaku promenu i drži greške
vidljive. Kod nas se greške **gase na svaku izmenu** (`showErrors` u reduceru),
da obrazac ne deluje kao da kažnjava napredak. Kad uvodiš RHF u novi ekran,
podesi `mode: 'onSubmit'` i ne uključuj `reValidateMode: 'onChange'` bez razloga.

---

## Kako podaci teku

```
                     ┌── čarobnjak (izbori koji menjaju cenu) ──┐
korisnik → dispatch → │  offerReducer → WizardState             │ → cena, sažetak
                     └─────────────────────────────────────────┘

                     ┌── forma (podaci ugovarača, kartica) ─────┐
korisnik →           │  React Hook Form + zodResolver           │ → dispatch tek na predaju
                     └─────────────────────────────────────────┘
```

**Jedan izvor istine po ekranu.** Prvi korak i korak pokrića drži
[`offerReducer`](src/features/offer/state/offerReducer.ts); podatke ugovarača
drži React Hook Form i predaje ih reduceru **tek kad prođu proveru**
(`{ type: 'setHolder' }`). Zato reducer nema akciju „polje po polju" — dok se
korak popunjava, u njemu namerno nema nepotpunih podataka.

### Šeme

| Šema | Gde | Šta pokriva |
|---|---|---|
| `restorableOfferSchema` | `features/offer/state/restorableOffer.ts` | zapis u `localStorage` |
| `holderSchema` | `domain/schemas/holder.ts` | podaci ugovarača |
| `cardSchema(now)` | `domain/schemas/card.ts` | platna kartica |

`restorableOfferSchema` stoji uz `persistence.ts`, a ne u `domain/`, jer opisuje
stanje čarobnjaka (`stepIndex`, `customDays`) — ne poslovno pravilo.

`oneOf()` u `domain/schemas/oneOf.ts` pravi Zod proveru iz već postojećeg
spiska (`ZONES`, `AGE_BANDS`…). Ne prepisuj te vrednosti u šemu — sutra neko
doda zonu, šema je odbije, a greška se vidi tek kao „sačuvana ponuda se ne
vraća".

### Kada korak ne pušta dalje

Kapija je uvek [`useWizardNavigation.goNext`](src/features/offer/useWizardNavigation.ts):

- Koraci čije stanje drži reducer → čita `WizardState` (`missingBasics`, `plan`,
  `termsAccepted`).
- Korak sa formom → poziva **kapiju koju je ekran registrovao**
  ([`stepGate.ts`](src/features/offer/stepGate.ts)), jer stanje forme nije u
  `WizardState`.

Odbijen pokušaj uvek radi tri stvari: pali `showErrors`, uvećava
`rejectedAttempts` (podrhtavanje dugmeta) i **odvodi korisnika do problema**
(`useFocusOnReject`). Poruka stoji uz kontrolu, nikad uz dugme; bez toast-ova.

## Stanje: `null` znači „nije izabrano"

Najvažnija konvencija u `WizardState`. `plan: null` **nije** isto što i
`plan: 'standard'`.

Bez te razlike prikaz ne može da bude iskren — sažetak bi tvrdio „Nivo pokrića:
Standard" na koraku gde to pitanje još nije postavljeno. Ista razlika stoji i u
budućem ugovoru prema servisu: zahtev za ponudu sa prvog koraka **nema** paket, a
odgovor vraća cenu za obe varijante.

Trenutno su `null` (odnosno `''` za `days`): `startDate`, `days`, `zone`,
`destination`, `tripPurpose`, `plan`. `destination` je i posle izbora zone
`null` kad je zona birana ručno (put kroz više zemalja) — zona tada stoji sama.

Tarifiranju su neke od tih vrednosti obavezan ulaz, pa `toOfferInput()` ima
imenovane zamene (`PLAN_BEFORE_CHOICE`, `ZONE_BEFORE_CHOICE`,
`PURPOSE_BEFORE_CHOICE`). **Dobijeni iznos se nikad ne prikazuje** dok izbor ne
postoji — postoje samo da `offer()` ostane totalna funkcija.

### Pravilo koje određuje šta sme da ima podrazumevanu vrednost

> **Može li korisnik da primeti grešku pre nego što ga zaboli?**
>
> Ako se pogrešna vrednost vidi na ekranu (trajanje → „Pokriće do 25.08.", broj
> putnika → „1 putnik") → podrazumevana vrednost je u redu, štedi vreme.
>
> Ako se otkriva tek **pri šteti** (zona, svrha putovanja, nivo pokrića, datum) →
> aplikacija je **ne sme** pretpostaviti. Pogrešna zona nije nelagodnost nego
> odbijena šteta, tri meseca kasnije, u bolnici u inostranstvu.

Sažeto: **aplikacija ne odlučuje ništa što menja šta je pokriveno.**

---

## Dizajn odluke koje su već donete

Ne preispituj ih bez razloga; ako ih menjaš, znaj šta si zamenio.

**Prikaz nikad ne tvrdi stanje koje ne odgovara stvarnosti.**
Sažetak prikazuje samo ono što je izabrano — red se pojavljuje kad je pitanje
odgovoreno. Cene nema dok nivo pokrića nije izabran (ni u bočnom sažetku, ni u
mobilnom zaglavlju, ni u podnožju). Izdata polisa prikazuje **sve** faze kao
završene (`progressIndex`, ne `phaseOf`).

**Izostanak se izgovara naglas.** Prazno mesto tamo gde se očekuje cena čita se
kao kvar, pa umesto iznosa stoji „Premija se računa u sledećem koraku."

**Dugme imenuje odredište.** „Izračunajte premiju" → „Nastavite na podatke" →
„Nastavite na plaćanje" → „Platite …". Natpis se ne menja u zavisnosti od
čekboksa — glavna akcija ne sme biti pokretna meta.

**Oznaka grupe iznad, lebdeća oznaka u polju.**
Polja za unos nose oznaku u sebi, koja se na fokus penje na okvir (`MuiInputLabel`
u temi). `SectionLabel` (13px, poluzadebljano, rečenični oblik) ostaje samo za
naslove grupa kontrola. Time je nestao red iznad svakog polja (~22px) bez
smanjenja dodirne mete — polje ostaje na 52px, 44px je donja granica. Verzal je
napušten: na prvom koraku se ponavljao osam puta i davao ekranu ton
administrativnog obrasca.

**Pitanje je glavni naslov ekrana.** „Kada putujete?" je `h2` (24 / 28 na
desktopu); naziv proizvoda u zaglavlju je tih (`h4`). Ikonice aviona u zaglavlju
nema — na to mesto ide logotip osiguravača.

**Zemlja pre zone.** „Gde putujete?" se odgovara zemljom (polje sa pretragom i
šest čestih odredišta), a zona se prikazuje kao **posledica** — „Zona pokrića:
Svet". Korisnik ne zna da je Turska „Svet", a ne „Evropa", i baš ta greška
izlazi na videlo tek pri šteti. Zone se biraju direktno samo za put kroz više
zemalja, iza dugmeta ispod polja; izbor zone briše zemlju (`setZone`), jer više
nije tačna. Zemlja i zona se menjaju samo zajedno (`setDestination`), a šema
sačuvane ponude odbija par koji se ne slaže.

**Fokus polja je neutralan, ne brend.** Generali crvena (`#C21B17`) i boja
greške (`#C0392B`) su praktično ista nijansa; crveni okvir na fokusu čitao se
kao greška. Crn okvir je proban i odbačen kao pretvrd. Polje u koje se kuca
dobija srednje sivu ivicu (`ink4`) i mek oreol; crvena ostaje za izbor, glavnu
akciju i grešku — greška zadržava crveni okvir i dok je polje u fokusu.

**Ikonice samo kao znak kategorije.** Imaju ih izbori kod kojih slika brže od
reči kaže o čemu je reč (ko putuje: jedna osoba / porodica); zone imaju svoje
oznake (EU / SV / SAD). Ne stavljaju se uz polja za unos ni uz dugmad, osim
strelice smera i kalendara koji najavljuje izbor datuma.

**Placeholder samo kad razrešava nedoumicu.** „npr. Marko" ne razrešava ništa.
`64 123 4567` uz telefon razrešava (da li se kuca vodeća nula), `MM/GG` uz karticu
razrešava. Ostali su izbačeni.

**Stanje se nikad ne saopštava samo bojom.** Završen korak nosi kvačicu umesto
broja; izabrana kartica nosi oznaku „Izabrano" (WCAG 1.4.1).

**Jedno sidro po sekciji.** Jedno neizabrano polje tera oko kroz celu sekciju na
putu do njega. Dva u istoj sekciji od ekrana prave formular, a ne dobija se
ništa. Prvi korak ima četiri sidra — po jedno u svakoj celini, poslednje na dnu.

**Modali nose samo naslov.** Podnaslovi su ponavljali ono što telo istog modala
već kaže, bliže stvari na koju se odnosi. Zaglavlje je `sticky` — svaki red u
njemu trajno oduzima visinu listu koji se na telefonu bori sa tastaturom.

**Mobilni se rešava zajedno sa desktopom, ne posle.** Više puta se desilo da
desktop postane iskren a telefon nastavi da tvrdi staro (`showHeaderPrice`,
`cta.note`). Kad menjaš prikaz, proveri **oba** — u jsdom-u se iscrtavaju oba
zaglavlja, pa test to neće uhvatiti.

---

## Testovi

Vitest + Testing Library, jsdom. `npm test`.

- **Proveravaj ono što korisnik vidi i što čitač ekrana čuje** — `getByRole`,
  `getByLabelText`, `toHaveAccessibleDescription`. Ne CSS klase, ne unutrašnje
  stanje.
- **Oznake čitaj iz `messages`**, nikad ne kucaj tekst u testu. Preimenovanje
  teksta ne sme da obori test.
- **Ograniči upit na deo strane** kad se isti tekst pojavljuje više puta —
  `within(screen.getByRole('complementary'))` za bočni sažetak.
- `domain/` testovi su najvredniji: brzi su i preživeće prepisivanje UI-ja.

### Zamke koje su nas već koštale vremena

| Zamka | Kako izgleda |
|---|---|
| **Prazan MUI `Select` renderuje zero-width space (U+200B)** | `textContent.trim()` je istinit i za prazno polje. Ne proveravaj „da li je izabrano" preko teksta. |
| **`aria-labelledby` ne stiže do padajuće liste** | MUI renderuje `div[role=combobox]`; oznaka ide kroz `slotProps.select.labelId`. `shared/components/Dropdown` to rešava. |
| **Naziv Premium kartice sadrži „Sve iz Standarda"** | Upit `/Standard/` pogađa obe kartice. Sidri: `/^Standard/`. |
| **jsdom nema `scrollIntoView`** | Zovi ga kroz `?.()`. `window.scrollTo` je zakrpljen u `test/setup.ts`. |
| **`getComputedStyle` u jsdom-u ne razrešava `var()`** | Tema radi sa `cssVariables: true` — boje proveravaj u pregledaču, ne u testu. |
| **Oba zaglavlja se iscrtavaju u testu** | `display: none` je medija upit; test „vidi" i mobilnu i desktop verziju. |

---

## Komentari

Komentar objašnjava **zašto**, nikad **šta**. Najvredniji su oni koji imenuju
grešku koju sprečavaju:

```ts
// `minmax(0, 1fr)`, ne `1fr`: podrazumevani minimum kolone je širina sadržaja,
// pa bi duži natpis razvukao svoju kolonu i pomerio krugove iz ravnomernog
// rasporeda umesto da se skrati.
```

Ako komentar prepričava kod, izbriši ga. Ako objašnjava odluku koju bi neko
sutra „popravio" nazad — obavezan je.

---

## Kad budemo uvodili Redux Toolkit

Zod i React Hook Form su uvedeni. RTK je jedino što ostaje sa prvobitnog spiska.

`offerReducer` je već čist reducer sa tipovanim akcijama i testovima, pa je
prelazak uglavnom preimenovanje: reducer → slice, `dispatch({ type })` →
`slice.actions`. Testovi su mreža ispod te izmene i treba da prođu
**nepromenjeni** — ako ih moraš menjati, migracija je otišla predaleko.

⚠️ **Ne cepaj stanje čarobnjaka na više slice-ova** po ekranima. Pravila su
unakrsna: `setTripType` menja `days`, `fitDaysToTripType` čuva „nije izabrano".
Podeljeno stanje bi te veze pretvorilo u `extraReducers` na četiri strane. Jedan
`offer` slice, ili nijedan.

Kandidati za odvojene slice-ove: `payment` (već je odvojen tok) i budući `quote`
(asinhron, sa `loading`/`error` — RTK Query se tu prirodno uklapa).

---

## Tarifiranje i backend — dogovoreno

Cena koja se **naplaćuje** mora da dolazi sa servera. Klijentska je informativna.

- Zahtev za ponudu je **bez stanja i ponovljiv** — ne „jedan poziv po ekranu".
- Odgovor vraća **obe varijante** (Standard i Premium) u jednom pozivu; sažetak
  poredi pakete i ne sme da košta dva zahteva.
- Vraća `quoteId`, `tariffVersion`, `validUntil` i **razradu sa šiframa**
  (natpise i dalje drži `messages`).
- Naplata šalje **`quoteId`, ne iznos**. Ako se tarifa pomerila, UI mora tražiti
  potvrdu pre zaduženja.
- Šalje se **`destinationCountry`, ne zona.** Zona je klasifikacija osiguravača i
  ume da se promeni; klijent ne sme da razvrstava rizik. (`COUNTRIES[].zone` u
  `domain/countries.ts` je privremeno tu.) UI već pita za zemlju
  (`WizardState.destination`); zona bez zemlje ostaje samo za put kroz više
  zemalja, i za taj slučaj ugovor mora da primi zonu.
- Otkaz putovanja traži **drugi poziv** — zavisi od cene aranžmana, koja se unosi
  tek na drugom koraku.
- U `iframe`-u je **sesija na kolačić mrtva** (blokada trećih strana). Token
  stiže kroz `init` poruku u `shared/embed/protocol.ts`.

Šav postoji: `offer(input)` je čista funkcija koja se zove na **jednom** mestu
(`useMemo` u `OfferProvider`). `features/payment/PaymentProvider.ts` je već
primer obrasca „interfejs + mock + upozorenje šta se menja u produkciji" — isto
uraditi za ponudu.
