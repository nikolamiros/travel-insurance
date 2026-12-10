import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import RadioGroup from '@mui/material/RadioGroup'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import TextField from '@mui/material/TextField'
import { DesktopDatePicker } from '@mui/x-date-pickers/DesktopDatePicker'
import { usePickerContext } from '@mui/x-date-pickers/hooks'
import { CalendarDays } from 'lucide-react'

import { formatLong, formatShort, today, toIso } from '@/domain/dates'
import {
  MAX_DAYS,
  MIN_DAYS,
  MULTI_ENTRY_DAY_OPTIONS,
  MULTI_ENTRY_MONTHS,
  SINGLE_TRIP_DAY_PRESETS,
} from '@/domain/pricing'
import { type TripType } from '@/domain/types'
import { messages } from '@/shared/i18n/messages'
import { LINE_HEIGHT_PROSE } from '@/shared/theme/tokens'
import { SectionLabel } from '@/shared/components/SectionLabel'
import { RadioTile } from '@/shared/components/RadioCard'
import {
  CoverageCalendarHeader,
  CoverageDay,
  CoverageLegend,
  compactCalendarSx,
  weekdayInitial,
} from '../CoverageCalendar'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'

const t = messages.dates

/**
 * Polje datuma kao okidač kalendara, a ne kao polje za kucanje.
 *
 * Podrazumevano polje pikera je podeljeno na delove (dan / mesec / godina): dok
 * je prazno prikazuje sam format — „DD. MMMM YYYY." — a klik označi onaj deo
 * koji je pogođen, kao da se u njemu kuca. Ovde se datum bira **isključivo iz
 * kalendara**, pa ti delovi ne služe ničemu, a plaćaju se praznim stanjem koje
 * se čita kao kvar i sitnim skakanjem označenog dela pri svakom kliku.
 *
 * Zato polje prikazuje ili izabran datum u punom obliku, ili poziv da se
 * izabere. Piker i dalje vodi kalendar; odavde dobija samo element na koji se
 * kači (`triggerRef`) i klik koji ga otvara.
 */
function DateTrigger({ error, message }: { error?: boolean; message?: string }) {
  const picker = usePickerContext<Date | null>()

  return (
    <TextField
      fullWidth
      inputRef={picker.triggerRef}
      value={picker.value ? formatLong(picker.value) : ''}
      placeholder={t.startPlaceholder}
      onClick={() => picker.setOpen(true)}
      error={error}
      {...(message ? { helperText: message } : {})}
      slotProps={{
        htmlInput: {
          // Vrednost stiže iz kalendara, pa kucanje nema šta da doprinese.
          readOnly: true,
          'aria-labelledby': 'start-date-label',
        },
        input: {
          endAdornment: (
            <Box aria-hidden sx={{ color: 'ink.4', display: 'flex', pr: 0.5 }}>
              <CalendarDays size={18} strokeWidth={1.9} />
            </Box>
          ),
        },
      }}
      // Datum je nosilac ovog koraka, pa se čita jače od ostalih polja;
      // podloga i okvir već stižu iz teme.
      sx={{
        '& input': { fontSize: 17, fontWeight: 600, letterSpacing: '-0.015em', cursor: 'pointer' },
        '& .MuiOutlinedInput-root': { cursor: 'pointer' },
      }}
    />
  )
}

/** Kada se putuje: početak osiguranja, broj ulazaka i trajanje. */
export function DatesStep() {
  const { state, startDate, endDate } = useOffer()
  const dispatch = useOfferDispatch()

  // Dok datum nije izabran, polje je prazno a kalendar ne boji nijedan dan —
  // period pokrića bez polaska ne postoji.
  const chosenDate = state.startDate ? startDate : null
  /*
    Kraj pokrića traži i trajanje. Bez njega je `coverageEnd` dodavao podrazumevani
    dan, pa je ekran tvrdio „Pokriće do" za trajanje koje niko nije izabrao.
  */
  const chosenEnd = chosenDate && state.days !== '' ? endDate : null
  const dateError = state.showErrors && state.startDate === null
  const durationError = state.showErrors && state.days === ''

  const presetSelected =
    !state.customDays && SINGLE_TRIP_DAY_PRESETS.includes(Number(state.days) as never)

  return (
    <Stack spacing={2.5}>
      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.panel}px`,
          p: 2.25,
          boxShadow: theme.layer.card,
        })}
      >
        <Stack spacing={2.25}>
          <Stack spacing={1} id="field-start-date">
            <SectionLabel component="label" id="start-date-label">
              {t.startLabel}
            </SectionLabel>
            {/*
              Zamenjuje ručno pisan kalendar iz prototipa: navigacija strelicama,
              srpska lokalizacija i ARIA oznake stižu iz komponente.
            */}
            <DesktopDatePicker
              value={chosenDate}
              minDate={today()}
              onChange={(value) => {
                if (value) dispatch({ type: 'setStartDate', iso: toIso(value) })
              }}
              views={['day']}
              disableHighlightToday
              showDaysOutsideCurrentMonth
              fixedWeekNumber={6}
              dayOfWeekFormatter={weekdayInitial}
              slots={{
                field: DateTrigger,
                day: CoverageDay,
                actionBar: CoverageLegend,
                calendarHeader: CoverageCalendarHeader,
              }}
              slotProps={{
                // Dan zna za period pokrića pa može da ga oboji.
                day: { coverageStart: chosenDate, coverageEnd: chosenEnd } as never,
                /*
                  Piker ne zna za naša dva propa — `DateTrigger` ih prima kao
                  svoja. Tip slota opisuje podrazumevano polje, pa je oznaka
                  ovde nužna dok je polje zamenjeno.
                */
                field: {
                  error: dateError,
                  message: dateError ? t.startRequired : undefined,
                } as never,
                desktopPaper: {
                  sx: (theme) => ({
                    mt: 1,
                    p: 1.5,
                    width: '100%',
                    maxWidth: 320,
                    border: '1px solid',
                    borderColor: 'line.medium',
                    borderRadius: 2,
                    boxShadow: theme.layer.pop,
                    ...compactCalendarSx,
                  }),
                },
              }}
            />
          </Stack>

          <FormControl>
            <FormLabel id="trip-type-label" sx={{ mb: 1.25 }}>
              <SectionLabel>{t.tripCountLabel}</SectionLabel>
            </FormLabel>
            <RadioGroup
              aria-labelledby="trip-type-label"
              value={state.tripType}
              onChange={(_, value) =>
                dispatch({ type: 'setTripType', tripType: value as TripType })
              }
              sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}
            >
              {(['single', 'multi'] as const).map((trip) => (
                <RadioTile key={trip} value={trip} selected={state.tripType === trip}>
                  <Typography variant="subtitle1">{t.trips[trip]}</Typography>
                </RadioTile>
              ))}
            </RadioGroup>
          </FormControl>

          {/*
            Trajanje zavisi od broja ulazaka: jedan ulazak se bira slobodno,
            a više ulazaka bira ukupan broj dana iz ponuđenih paketa.
          */}
          <Stack spacing={1.25} id="field-duration">
            <SectionLabel id="duration-label">{t.durationLabel}</SectionLabel>

            {durationError && (
              <FormHelperText
                error
                sx={(theme) => ({
                  m: 0,
                  animation: `drop .24s ${theme.easing.standard} both`,
                })}
              >
                {t.durationRequired}
              </FormHelperText>
            )}

            {state.tripType === 'multi' ? (
              <>
                <ToggleButtonGroup
                  exclusive
                  value={Number(state.days)}
                  onChange={(_, value: number | null) => {
                    if (value !== null) dispatch({ type: 'setDays', days: value, custom: false })
                  }}
                  aria-labelledby="duration-label"
                  sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' } }}
                >
                  {MULTI_ENTRY_DAY_OPTIONS.map((days) => (
                    <ToggleButton key={days} value={days}>
                      {t.multiDayOption(MULTI_ENTRY_MONTHS, days)}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
                <Typography
                  variant="caption"
                  sx={{ color: 'ink.4', lineHeight: LINE_HEIGHT_PROSE }}
                >
                  {t.multiHint(MULTI_ENTRY_MONTHS)}
                </Typography>
              </>
            ) : (
              <>
                <ToggleButtonGroup
                  exclusive
                  value={presetSelected ? Number(state.days) : null}
                  onChange={(_, value: number | null) => {
                    if (value !== null) dispatch({ type: 'setDays', days: value, custom: false })
                  }}
                  aria-labelledby="duration-label"
                  sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}
                >
                  {SINGLE_TRIP_DAY_PRESETS.map((days) => (
                    <ToggleButton key={days} value={days}>
                      {t.dayOption(days)}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>

            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={() => dispatch({ type: 'toggleCustomDays' })}
                aria-expanded={state.customDays}
                sx={{
                  minHeight: 44,
                  px: 2,
                  borderStyle: 'dashed',
                  borderWidth: 1.5,
                  borderColor: state.customDays ? 'primary.main' : 'line.strong',
                  bgcolor: state.customDays ? 'tint.bg' : 'transparent',
                  color: state.customDays ? 'primary.main' : 'ink.3',
                  '&:hover': { borderWidth: 1.5, borderStyle: 'dashed' },
                }}
              >
                {state.customDays ? t.customToggleOpen : t.customToggle(MAX_DAYS)}
              </Button>

              {state.customDays && (
                <Stack
                  direction="row"

                  sx={[
                    { alignItems: 'center', gap: 0.75 },
                    (theme) => ({
                      p: 0.5,
                      border: '1.5px solid',
                      borderColor: 'primary.main',
                      borderRadius: `${theme.radius.chip}px`,
                      bgcolor: 'tint.bg',
                      animation: `drop .2s ${theme.easing.standard} both`,
                    }),
                  ]}
                >
                  <IconButton
                    aria-label={t.decrement}
                    onClick={() =>
                      dispatch({
                        type: 'setDays',
                        days: Math.max(MIN_DAYS, Number(state.days || MIN_DAYS) - 1),
                        custom: true,
                      })
                    }
                    sx={stepperButtonSx}
                  >
                    −
                  </IconButton>
                  <TextField
                    value={state.days}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '')
                      dispatch({
                        type: 'setDays',
                        days: raw === '' ? '' : Number(raw),
                        custom: true,
                      })
                    }}
                    onBlur={() => {
                      if (state.days === '')
                        dispatch({ type: 'setDays', days: MIN_DAYS, custom: true })
                    }}
                    /*
                      Bez `label` — `hiddenLabel` važi samo za `filled` varijantu,
                      pa se oznaka iscrtavala i na 34px širine odsecala na „B".
                      Pristupačno ime nosi `aria-label` ispod.
                    */
                    slotProps={{
                      htmlInput: {
                        inputMode: 'numeric',
                        'aria-label': t.customFieldLabel,
                        style: { textAlign: 'right', padding: 0, width: 34 },
                      },
                    }}
                    sx={{
                      width: 'auto',
                      '& .MuiOutlinedInput-root': {
                        bgcolor: 'transparent',
                        minHeight: 'auto',
                        fontSize: 17,
                        fontWeight: 700,
                      },
                      /*
                        Brojač već ima svoj okvir, pa polje u njemu ostaje bez
                        linije u svim stanjima. `!important` je ovde najkraći
                        način da nadjača temu, koja stanja cilja sa `&&`.
                      */
                      '& .MuiOutlinedInput-notchedOutline': { border: '0 !important' },
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{ fontWeight: 600, color: 'tint.text', pr: 0.5 }}
                  >
                    {t.daysUnit}
                  </Typography>
                  <IconButton
                    aria-label={t.increment}
                    onClick={() =>
                      dispatch({
                        type: 'setDays',
                        days: Math.min(MAX_DAYS, Number(state.days || MIN_DAYS) + 1),
                        custom: true,
                      })
                    }
                    sx={stepperButtonSx}
                  >
                    +
                  </IconButton>
                </Stack>
              )}
                </Stack>
              </>
            )}

            {chosenEnd && (
              <Stack direction="row" sx={[{ alignItems: 'center', gap: 1 }, { pt: 0.25 }]}>
                <Box sx={{ width: 6, height: 6, borderRadius: '999px', bgcolor: 'primary.main' }} />
                <Typography variant="body2" sx={{ color: 'ink.3' }}>
                  {t.coverageUntil(formatShort(chosenEnd))}
                </Typography>
              </Stack>
            )}
          </Stack>

        </Stack>
      </Paper>
    </Stack>
  )
}

const stepperButtonSx = {
  width: 34,
  height: 34,
  flex: 'none',
  border: '1px solid',
  borderColor: 'tint.line',
  borderRadius: 1,
  bgcolor: 'background.paper',
  fontSize: 17,
  fontWeight: 600,
  color: 'primary.main',
  '&:hover': { borderColor: 'primary.main', bgcolor: 'background.paper' },
} as const
