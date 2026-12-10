import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import FormControl from '@mui/material/FormControl'
import FormLabel from '@mui/material/FormLabel'
import RadioGroup from '@mui/material/RadioGroup'
import { useCallback } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Info } from 'lucide-react'

import {
  cities,
  municipalitiesOf,
  nextAddress,
  streetsOf,
  type AddressField,
} from '@/domain/addresses'
import { COUNTRIES } from '@/domain/countries'
import { CITIZENSHIPS } from '@/domain/types'
import { JMBG_LENGTH, digitsOnly } from '@/domain/validation'
import { holderSchema, type HolderDetails, type HolderField } from '@/domain/schemas/holder'
import { messages } from '@/shared/i18n/messages'
import { LINE_HEIGHT_PROSE } from '@/shared/theme/tokens'
import { Dropdown } from '@/shared/components/Dropdown'
import { PhoneField } from '@/shared/components/PhoneField'
import { RadioTile } from '@/shared/components/RadioCard'
import { SectionLabel } from '@/shared/components/SectionLabel'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'
import { useFocusOnReject } from '../useFocusOnReject'
import { useStepGate, type StepGateRef } from '../stepGate'

const t = messages.details

/**
 * Polja redom kojim stoje na ekranu.
 *
 * Po ovom redosledu se bira do kog se polja odlazi kad korak ne prođe — mora da
 * prati raspored, ne abecedu. `citizenship` nije u spisku jer uvek ima vrednost.
 */
const FIELD_ORDER: readonly HolderField[] = [
  'name',
  'surname',
  'email',
  'phone',
  'citizenshipCountry',
  'jmbg',
  'city',
  'municipality',
  'street',
  'houseNumber',
]

export function DetailsStep({ gateRef }: { gateRef: StepGateRef }) {
  const { state } = useOffer()
  const dispatch = useOfferDispatch()

  /*
    Deset tekstualnih polja koja se predaju kao celina — ovde React Hook Form
    zarađuje svoje mesto (vidi pravilo u CLAUDE.md). Za razliku od prvog koraka,
    ništa odavde ne menja cenu uživo, pa reducer ne mora da vidi svaki pritisak
    tastera.

    `mode: 'onSubmit'`: greške se pojavljuju tek posle pokušaja da se ide dalje.
    Podrazumevani `reValidateMode: 'onChange'` ih zatim gasi **po polju** čim se
    popravi — ranije ih je reducer gasio sve odjednom, na bilo koju izmenu.
  */
  const {
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    trigger,
    formState: { errors, isSubmitted },
  } = useForm<HolderDetails>({
    // Povratak na korak vraća već unete podatke — reducer ih čuva između koraka.
    defaultValues: state.holder,
    resolver: zodResolver(holderSchema),
    mode: 'onSubmit',
    /*
      Fokusiranje prepuštamo `useFocusOnReject`-u. RHF fokusira po `ref`-u polja,
      a kod padajućih listi to je MUI-jev **skriveni** `input` (`aria-hidden`) —
      Chrome to prijavljuje kao grešku, a korisnik čitača ekrana dobija fokus na
      nešto što mu je sakriveno.
    */
    shouldFocusError: false,
  })

  /*
    Kapija: čarobnjak ne može da pročita stanje forme, pa mu ekran daje proveru.
    Podaci ulaze u reducer **tek kad prođu**, što znači da nema trenutka u kome
    postoje dva izvora istine.
  */
  const gate = useCallback(async () => {
    let passed = false
    await handleSubmit((holder) => {
      dispatch({ type: 'setHolder', holder })
      passed = true
    })()
    return passed
  }, [handleSubmit, dispatch])
  useStepGate(gateRef, gate)

  /*
    Isto odvođenje do problema kao na ostalim koracima. Bez toga korisnik na
    telefonu pritisne dugme u lepljivom podnožju, ništa se vidljivo ne desi, a
    crvena poruka stoji stotinama piksela iznad — van ekrana.
  */
  const firstInvalid = FIELD_ORDER.find((field) => errors[field])
  useFocusOnReject(firstInvalid ? `[data-field="${firstInvalid}"]` : null)

  const citizenship = watch('citizenship')
  const city = watch('city')
  const municipality = watch('municipality')
  const postalCode = watch('postalCode')

  /**
   * Upis vrednosti koju forma ne prima kroz `field.onChange` (kaskada adrese,
   * državljanstvo).
   *
   * `shouldValidate` prati `isSubmitted`, i to je bitno u oba smera: pre prvog
   * pokušaja se ne sme proveravati, jer bi korak pocrveneo pre nego što je
   * korisnik išta uneo — a **posle** pokušaja se mora, jer `setValue` sam po
   * sebi ne pokreće proveru. Bez toga izbor grada i opštine ne skloni crvenu
   * poruku ispod njih, iako je vrednost ispravna.
   */
  const setField = (field: HolderField, value: string) =>
    setValue(field, value, { shouldValidate: isSubmitted })

  /*
    Državljanstvo menja pravilo za JMBG i određuje da li se traži država
    državljanstva. `setValue` sa proverom proverava **samo upisano polje**, pa je
    poruka pravila za strance („Posle datuma rođenja idu šest nula") ostajala i
    posle povratka na „Srpsko". Posle prvog pokušaja se zato proveravaju sva tri.
  */
  const chooseCitizenship = (value: string) => {
    setField('citizenship', value)
    if (isSubmitted) void trigger(['citizenshipCountry', 'jmbg'])
  }

  /*
    Kaskada je čista funkcija u `domain/addresses.ts` — forma samo upisuje
    rezultat. Bez toga bi „izbor grada poništava ulicu" bilo pravilo skriveno u
    komponenti, netestirano i lako da se izgubi pri sledećem prepravljanju.
  */
  const chooseAddress = (field: AddressField) => (value: string) => {
    const next = nextAddress(getValues(), field, value)
    setField('city', next.city)
    setField('municipality', next.municipality)
    setField('street', next.street)
    setField('postalCode', next.postalCode)
  }

  const toOptions = (values: string[]) => values.map((value) => ({ value, label: value }))

  const cityOptions = toOptions(cities())
  const municipalityOptions = toOptions(municipalitiesOf(city))
  const streetOptions = toOptions(streetsOf(city, municipality))
  const countryOptions = COUNTRIES.map((country) => ({ value: country.code, label: country.name }))

  const message = (field: HolderField) => errors[field]?.message

  /** Zajednički propovi polja: `error` + `helperText` vezuju poruku preko `aria-describedby`. */
  const fieldProps = (field: HolderField) => ({
    id: `holder-${field}`,
    'data-field': field,
    error: Boolean(message(field)),
    ...(message(field) ? { helperText: message(field) } : {}),
  })

  /** Tekstualno polje vezano za formu — `Controller` jer MUI polje nije `ref`-om upravljano. */
  const textField = (field: HolderField, props: Record<string, unknown> = {}) => (
    <Controller
      control={control}
      name={field}
      render={({ field: bound }) => <TextField {...fieldProps(field)} {...bound} {...props} />}
    />
  )
  const foreignHolder = citizenship === 'foreign'
  const jmbgDigits = digitsOnly(watch('jmbg')).length

  return (
    <Stack spacing={2.5}>
      <Typography variant="h2">{t.title}</Typography>

      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.panel}px`,
          p: 2.25,
          boxShadow: theme.layer.card,
        })}
      >
        {/*
          Razmak je veći nego dok su oznake stajale iznad polja: tada je prazan
          red pravio granicu između pitanja, a sada su polja gole kutije koje se
          na 14px slivaju u jedan blok.
        */}
        <Stack spacing={2}>
          {/*
            Na telefonu jedno ispod drugog: na 430px dve kolone daju polja od
            ~180px, u kojima duže prezime nema gde da stane, a lebdeća oznaka i
            uneta vrednost se tuku za isti prostor.
          */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: { xs: 2, sm: 1.25 },
            }}
          >
            {textField('name', { label: t.name, autoComplete: 'given-name' })}
            {textField('surname', { label: t.surname, autoComplete: 'family-name' })}
          </Box>

          {textField('email', {
            label: t.email,
            type: 'email',
            autoComplete: 'email',
            slotProps: { htmlInput: { inputMode: 'email' } },
          })}

          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <PhoneField
                id="holder-phone"
                field="phone"
                value={field.value}
                onChange={field.onChange}
                error={Boolean(message('phone'))}
                {...(message('phone') ? { helperText: message('phone') } : {})}
              />
            )}
          />

          <Box sx={{ pt: 1.75, borderTop: '1px solid', borderColor: 'line.soft' }}>
            <Stack spacing={1.75}>
              <FormControl>
                <FormLabel id="citizenship-label" sx={{ mb: 1.25 }}>
                  <SectionLabel>{t.citizenshipLabel}</SectionLabel>
                </FormLabel>
                <RadioGroup
                  aria-labelledby="citizenship-label"
                  value={citizenship}
                  onChange={(_, value) => chooseCitizenship(value)}
                  sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}
                >
                  {CITIZENSHIPS.map((option) => (
                    <RadioTile key={option} value={option} selected={citizenship === option}>
                      <Typography variant="subtitle1">{t.citizenships[option]}</Typography>
                    </RadioTile>
                  ))}
                </RadioGroup>
              </FormControl>

              {/* Kod dvojnog državljanstva se traži ona druga država, ne Srbija. */}
              {citizenship !== 'domestic' && (
                <Controller
                  control={control}
                  name="citizenshipCountry"
                  render={({ field }) => (
                    <Dropdown
                      field="citizenshipCountry"
                      label={t.citizenshipCountryLabel}
                      value={field.value}
                      options={countryOptions}
                      onChange={field.onChange}
                      error={Boolean(message('citizenshipCountry'))}
                      {...(message('citizenshipCountry')
                        ? { helperText: message('citizenshipCountry') }
                        : {})}
                    />
                  )}
                />
              )}

              <Controller
                control={control}
                name="jmbg"
                render={({ field }) => (
                  <TextField
                    {...fieldProps('jmbg')}
                    label={t.jmbg}
                    value={field.value}
                    onBlur={field.onBlur}
                    inputRef={field.ref}
                    onChange={(e) =>
                      field.onChange(digitsOnly(e.target.value).slice(0, JMBG_LENGTH))
                    }
                    slotProps={{
                      /*
                    Brojač je uz sam unos, ne iznad polja: sa oznakom u polju nema
                    više reda u koji bi stao, a i tako stoji tamo gde se gleda dok
                    se kuca trinaest cifara.
                  */
                      input: {
                        endAdornment: (
                          <Typography
                            variant="caption"
                            sx={{
                              pr: 2,
                              flex: 'none',
                              fontWeight: 600,
                              fontVariantNumeric: 'tabular-nums',
                              color: jmbgDigits === JMBG_LENGTH ? 'primary.main' : 'ink.5',
                            }}
                          >
                            {jmbgDigits}/{JMBG_LENGTH}
                          </Typography>
                        ),
                      },
                      htmlInput: {
                        inputMode: 'numeric',
                        maxLength: JMBG_LENGTH,
                        style: { letterSpacing: '0.06em', fontVariantNumeric: 'tabular-nums' },
                      },
                    }}
                  />
                )}
              />

              {/* Napomena samo kad menja šta se upisuje — stranac nema matični broj. */}
              {foreignHolder && (
                <Typography
                  variant="caption"
                  sx={{ color: 'ink.5', display: 'block', lineHeight: LINE_HEIGHT_PROSE }}
                >
                  {t.jmbgNoteForeign}
                </Typography>
              )}

              {/* Posledica izbora, ne greška — zato tint, a ne crveno. */}
              {foreignHolder && (
                <Stack
                  direction="row"
                  sx={(theme) => ({
                    gap: 1.25,
                    p: 1.5,
                    borderRadius: `${theme.radius.field}px`,
                    bgcolor: 'tint.bg',
                    border: '1px solid',
                    borderColor: 'tint.line',
                    animation: `drop .24s ${theme.easing.standard} both`,
                  })}
                >
                  <Box
                    aria-hidden
                    sx={{ color: 'tint.text', display: 'flex', flex: 'none', mt: 0.125 }}
                  >
                    <Info size={16} strokeWidth={2.2} />
                  </Box>
                  <Typography
                    variant="subtitle2"
                    sx={{ color: 'tint.text', fontWeight: 400, lineHeight: LINE_HEIGHT_PROSE }}
                  >
                    {t.foreignCoverageWarning}
                  </Typography>
                </Stack>
              )}
            </Stack>
          </Box>
        </Stack>
      </Paper>

      {/*
        Adresa prati kaskadu PTT servisa: grad → opština → ulica → broj. Izbor
        uzvodnog polja poništava nizvodna (vidi `setAddress` u reduceru), a
        opština se prikazuje samo kad grad ima više od jedne.

        Polja su u dva reda po dva, ne u četiri reda — kaskada je nužna zbog
        podataka, ali ne mora da izgleda kao obrazac.
      */}
      <Stack spacing={1.25}>
        <SectionLabel>{t.address}</SectionLabel>
        <Paper
          sx={(theme) => ({
            borderRadius: `${theme.radius.panel}px`,
            overflow: 'hidden',
            boxShadow: theme.layer.card,
          })}
        >
          <AddressMap city={city} />
          <Stack spacing={1.5} sx={{ p: 1.75 }}>
            <Box
              sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}
            >
              <Controller
                control={control}
                name="city"
                render={({ field }) => (
                  <Dropdown
                    field="city"
                    label={t.city}
                    value={field.value}
                    options={cityOptions}
                    onChange={chooseAddress('city')}
                    error={Boolean(message('city'))}
                    helperText={message('city') ?? ' '}
                  />
                )}
              />

              {/*
                Opština uvek stoji na ekranu, samo je nedostupna dok grad nije
                izabran ili kad grad ima jednu opštinu — reducer je tada već
                postavio, pa se vidi kao popunjena. Skrivanje polja pomeralo bi
                raspored pri svakoj promeni grada.
              */}
              <Controller
                control={control}
                name="municipality"
                render={({ field }) => (
                  <Dropdown
                    field="municipality"
                    label={t.municipality}
                    value={field.value}
                    options={municipalityOptions}
                    onChange={chooseAddress('municipality')}
                    disabled={municipalityOptions.length <= 1}
                    error={Boolean(message('municipality'))}
                    helperText={message('municipality') ?? ' '}
                  />
                )}
              />
            </Box>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 120px' },
                gap: 1.25,
              }}
            >
              <Controller
                control={control}
                name="street"
                render={({ field }) => (
                  <Dropdown
                    field="street"
                    label={t.street}
                    value={field.value}
                    options={streetOptions}
                    onChange={chooseAddress('street')}
                    // Prazna lista dok opština nije izabrana — otvaranje bi dalo
                    // prazan meni, što deluje kao kvar.
                    disabled={streetOptions.length === 0}
                    error={Boolean(message('street'))}
                    helperText={message('street') ?? ' '}
                  />
                )}
              />

              {textField('houseNumber', {
                label: t.houseNumber,
                autoComplete: 'address-line2',
                // Prazan red ispod, koliko i `helperText` na susednoj listi ulica
                // — bez njega su dva polja u istom redu različite visine.
                helperText: message('houseNumber') ?? ' ',
              })}
            </Box>

            {/* Poštanski broj stiže uz ulicu — podatak, ne polje za unos. */}
            {postalCode && (
              <Typography variant="caption" sx={{ color: 'ink.4', px: 0.25 }}>
                {t.resolvedAddress(municipality, postalCode, city)}
              </Typography>
            )}
          </Stack>
        </Paper>
      </Stack>
    </Stack>
  )
}

/**
 * Dekorativna mapa — pin se pomera prema gradu iz šifarnika.
 *
 * Namerno **nije** prava mapa. Pravi provajder pločica nosi ključ, trošak,
 * pristanak za obradu podataka i još jedan strani izvor koji domaćini moraju da
 * dozvole u `iframe`-u. Korisnik ovde ne bira tačku na mapi nego prijavljuje
 * adresu prebivališta iz zvaničnog registra — mapa to ne može da potvrdi.
 */
function AddressMap({ city }: { city: string }) {
  const index = city === 'Novi Sad' ? 1 : city === 'Niš' ? 2 : 0
  const positions = [
    { left: '50%', top: '46%' },
    { left: '34%', top: '58%' },
    { left: '66%', top: '38%' },
  ] as const
  const pin = positions[index] ?? positions[0]
  const hasAddress = city.length > 0

  return (
    <Box
      aria-hidden
      sx={{ position: 'relative', height: 168, bgcolor: 'surfaceSubtle', overflow: 'hidden' }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          opacity: 0.5,
          background:
            'repeating-linear-gradient(90deg, transparent 0 46px, var(--mui-palette-line-strong) 46px 48px), repeating-linear-gradient(0deg, transparent 0 38px, var(--mui-palette-line-strong) 38px 40px)',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          left: '-10%',
          top: '42%',
          width: '120%',
          height: 12,
          bgcolor: 'background.paper',
          transform: 'rotate(-6deg)',
          opacity: 0.9,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          left: '28%',
          top: '-10%',
          width: 10,
          height: '120%',
          bgcolor: 'background.paper',
          transform: 'rotate(9deg)',
          opacity: 0.9,
        }}
      />
      <Box
        sx={(theme) => ({
          position: 'absolute',
          transform: 'translate(-50%,-100%)',
          display: 'grid',
          placeItems: 'center',
          transition: `left .5s ${theme.easing.standard}, top .5s ${theme.easing.standard}`,
          left: pin.left,
          top: pin.top,
        })}
      >
        <Box
          sx={{
            position: 'absolute',
            width: 16,
            height: 16,
            borderRadius: '999px',
            bgcolor: 'primary.main',
            animation: 'ping 2.4s ease-out infinite',
          }}
        />
        <Box
          sx={{
            width: 16,
            height: 16,
            borderRadius: '999px',
            bgcolor: 'primary.main',
            boxShadow: '0 0 0 3px var(--mui-palette-background-paper), 0 4px 10px rgba(0,0,0,.22)',
          }}
        />
      </Box>
      {hasAddress && (
        <Typography
          variant="caption"
          sx={(theme) => ({
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 10,
            fontWeight: 600,
            bgcolor: 'color-mix(in oklab, var(--mui-palette-background-paper) 88%, transparent)',
            backdropFilter: 'blur(8px)',
            px: 1.375,
            py: 1,
            borderRadius: 1.25,
            boxShadow: '0 2px 8px rgba(0,0,0,.12)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            animation: `drop .25s ${theme.easing.standard} both`,
          })}
        >
          {city}
        </Typography>
      )}
    </Box>
  )
}
