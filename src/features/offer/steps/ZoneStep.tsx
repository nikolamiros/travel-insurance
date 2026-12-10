import { useRef, useState } from 'react'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Collapse from '@mui/material/Collapse'
import FormHelperText from '@mui/material/FormHelperText'
import Paper from '@mui/material/Paper'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { ChevronDown } from 'lucide-react'

import {
  POPULAR_COUNTRY_CODES,
  ZONE_DESCRIPTIONS,
  ZONE_NAMES,
  ZONE_SHORT,
  countryByCode,
  findCountries,
} from '@/domain/countries'
import { ZONES, type Country, type Zone } from '@/domain/types'
import { messages } from '@/shared/i18n/messages'
import { LINE_HEIGHT_PROSE, LIST_POPUP_GAP, LIST_POPUP_MAX_HEIGHT } from '@/shared/theme/tokens'
import { prefersReducedMotion } from '@/shared/theme/motion'
import { SectionLabel } from '@/shared/components/SectionLabel'
import { RadioCard } from '@/shared/components/RadioCard'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'

const t = messages.dates

const ALL_COUNTRIES = findCountries('')

const POPULAR_COUNTRIES = POPULAR_COUNTRY_CODES.map(countryByCode).filter(
  (country): country is Country => country !== undefined,
)

/** Lista, razmak do polja i malo vazduha do ivice ekrana. */
const LIST_ROOM = LIST_POPUP_MAX_HEIGHT + LIST_POPUP_GAP + 24

/**
 * Lista se otvara isključivo ispod polja. Kad je polje nisko na ekranu, MUI bi
 * je preklopio nagore, preko kartice sa datumima — pa se strana pomera tek
 * toliko da lista stane, kao kod pretrage na sajtovima za putovanja.
 */
function makeRoomBelow(field: HTMLElement | null) {
  if (!field) return
  const viewport = window.visualViewport?.height ?? window.innerHeight
  const missing = field.getBoundingClientRect().bottom + LIST_ROOM - viewport
  if (missing > 0) {
    window.scrollBy({ top: missing, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }
}

/**
 * Gde se putuje — pitanje se postavlja zemljom, a zona sledi iz nje.
 *
 * Zona je klasifikacija osiguravača: „Svet" ne kaže putniku da li je Turska
 * unutra. Zato je prvo polje zemlja, a ispod nje potvrda zone koju je izbor
 * doneo. Zone se biraju direktno samo kad se putuje kroz više zemalja — tada
 * zemlja ne bi bila istinita, pa je izbor zone briše (vidi `setZone`).
 *
 * Svrha putovanja je u `PurposeField`.
 */
export function ZoneStep() {
  const { state } = useOffer()
  const dispatch = useOfferDispatch()
  const country = state.destination === null ? null : (countryByCode(state.destination) ?? null)
  const zoneError = state.showErrors && state.zone === null

  // Ponuda vraćena sa zonom bez zemlje znači da je korisnik zonu birao sam —
  // panel se tada otvara, da izbor ne bi bio sakriven.
  const [zonesOpen, setZonesOpen] = useState(state.zone !== null && state.destination === null)

  const errorProps = zoneError ? { 'aria-describedby': 'zone-error' } : {}
  const fieldRef = useRef<HTMLDivElement>(null)

  return (
    <Stack spacing={1.25} id="field-zone">
      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.panel}px`,
          p: 2.25,
          boxShadow: theme.layer.card,
        })}
      >
        <Stack spacing={2}>
          {/* Omotač drži poruku uz polje — razmak `Stack`-a bi je odvojio. */}
          <Box>
            <Autocomplete<Country>
              ref={fieldRef}
              options={ALL_COUNTRIES}
              onOpen={() => makeRoomBelow(fieldRef.current)}
              slotProps={{ popper: { modifiers: [{ name: 'flip', enabled: false }] } }}
              value={country}
              onChange={(_, next) => {
                if (next) dispatch({ type: 'setDestination', code: next.code })
                else if (state.destination !== null) dispatch({ type: 'clearDestination' })
              }}
              filterOptions={(_, { inputValue }) => findCountries(inputValue)}
              getOptionLabel={(option) => option.name}
              isOptionEqualToValue={(option, value) => option.code === value.code}
              autoHighlight
              noOptionsText={t.searchEmpty}
              clearText={t.countryClear}
              openText={t.countryOpen}
              closeText={t.countryClose}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label={t.countryLabel}
                  placeholder={t.countryPlaceholder}
                  error={zoneError}
                  slotProps={{
                    ...params.slotProps,
                    htmlInput: { ...params.slotProps.htmlInput, ...errorProps },
                  }}
                />
              )}
              renderOption={(props, option) => {
                const { key, ...rest } = props
                return (
                  <Box component="li" key={key} {...rest} sx={{ gap: 1.5 }}>
                    <Typography
                      variant="body1"
                      sx={{ flex: 1, minWidth: 0, fontWeight: 'inherit' }}
                    >
                      {option.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'ink.4', whiteSpace: 'nowrap' }}>
                      {ZONE_NAMES[option.zone]}
                    </Typography>
                  </Box>
                )
              }}
            />
            {/* Ispod polja, kao kod ostalih polja — ne ispod dugmeta za zone. */}
            {zoneError && (
              <FormHelperText
                id="zone-error"
                error
                sx={(theme) => ({
                  mx: 1.75,
                  animation: `drop .24s ${theme.easing.standard} both`,
                })}
              >
                {t.zoneRequired}
              </FormHelperText>
            )}
          </Box>

          {/*
            Potvrda zone je odgovor na izbor, pa je čitač ekrana izgovara; brzi
            izbor ispod nje se tada sklanja jer bi samo ponovio polje iznad.
          */}
          <Box aria-live="polite">{country && <ZoneConfirmation zone={country.zone} />}</Box>

          {!country && (
            <Stack spacing={1}>
              <SectionLabel id="popular-label">{t.popularLabel}</SectionLabel>
              <Box
                role="group"
                aria-labelledby="popular-label"
                sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
              >
                {POPULAR_COUNTRIES.map((popular) => (
                  <Chip
                    key={popular.code}
                    label={popular.name}
                    variant="outlined"
                    onClick={() => dispatch({ type: 'setDestination', code: popular.code })}
                    sx={{
                      height: 36,
                      borderRadius: '999px',
                      borderWidth: 1.5,
                      borderColor: 'line.medium',
                      color: 'ink.2',
                      typography: 'subtitle2',
                      transition: 'border-color .15s ease, background-color .15s ease',
                      '& .MuiChip-label': { px: 1.5 },
                      '&&:hover': { borderColor: 'tint.line', bgcolor: 'tint.bg' },
                    }}
                  />
                ))}
              </Box>
            </Stack>
          )}
        </Stack>
      </Paper>

      <Button
        onClick={() => setZonesOpen((open) => !open)}
        aria-expanded={zonesOpen}
        aria-controls="zone-options"
        endIcon={
          <Box
            component="span"
            aria-hidden
            sx={{
              display: 'flex',
              transition: 'transform .2s ease',
              transform: zonesOpen ? 'rotate(180deg)' : 'none',
            }}
          >
            <ChevronDown size={16} strokeWidth={2.2} />
          </Box>
        }
        sx={{
          alignSelf: 'flex-start',
          color: 'primary.main',
          typography: 'subtitle2',
          px: 1,
          ml: -1,
          textAlign: 'left',
        }}
      >
        {zonesOpen ? t.multiCountryClose : t.multiCountryOpen}
      </Button>

      {/* Omotač stoji i dok je panel zatvoren, da `aria-controls` ima na šta da pokaže. */}
      <Box id="zone-options">
        <Collapse in={zonesOpen} unmountOnExit>
          <Stack spacing={1.25} sx={{ pt: 0.5 }}>
            <SectionLabel id="zone-label">{t.zoneLabel}</SectionLabel>
            <RadioGroup
              aria-labelledby="zone-label"
              {...errorProps}
              value={state.zone ?? ''}
              onChange={(_, value) => dispatch({ type: 'setZone', zone: value as Zone })}
              sx={{ gap: 1.25 }}
            >
              {ZONES.map((zone) => (
                <RadioCard key={zone} value={zone} selected={state.zone === zone}>
                  <Stack direction="row" sx={{ alignItems: 'center', gap: 1.75 }}>
                    <ZoneBadge zone={zone} active={state.zone === zone} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h4">{ZONE_NAMES[zone]}</Typography>
                      <Typography
                        variant="subtitle2"
                        sx={{ color: 'ink.4', fontWeight: 400, lineHeight: LINE_HEIGHT_PROSE }}
                      >
                        {ZONE_DESCRIPTIONS[zone]}
                      </Typography>
                    </Box>
                  </Stack>
                </RadioCard>
              ))}
            </RadioGroup>
          </Stack>
        </Collapse>
      </Box>
    </Stack>
  )
}

function ZoneConfirmation({ zone }: { zone: Zone }) {
  return (
    <Stack
      direction="row"
      sx={(theme) => ({
        alignItems: 'center',
        gap: 1.5,
        p: 1.25,
        borderRadius: `${theme.radius.field}px`,
        bgcolor: 'tint.bg',
        animation: `drop .2s ${theme.easing.standard} both`,
      })}
    >
      <ZoneBadge zone={zone} active />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {t.coverageZone(ZONE_NAMES[zone])}
        </Typography>
        <Typography
          variant="subtitle2"
          sx={{ color: 'ink.3', fontWeight: 400, lineHeight: LINE_HEIGHT_PROSE }}
        >
          {ZONE_DESCRIPTIONS[zone]}
        </Typography>
      </Box>
    </Stack>
  )
}

function ZoneBadge({ zone, active }: { zone: Zone; active: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: 40,
        height: 40,
        borderRadius: 1.5,
        display: 'grid',
        placeItems: 'center',
        flex: 'none',
        fontSize: 15,
        fontWeight: 700,
        letterSpacing: '-0.02em',
        bgcolor: active ? 'primary.main' : 'surfaceSubtle',
        color: active ? 'primary.contrastText' : 'ink.4',
      }}
    >
      {ZONE_SHORT[zone]}
    </Box>
  )
}
