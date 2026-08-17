import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { PickerDay, type PickerDayProps } from '@mui/x-date-pickers/PickerDay'
import { addMonths, format, startOfMonth } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { LOCALE } from '@/domain/dates'
import { messages } from '@/shared/i18n/messages'

/**
 * Kalendar iz prototipa ne pokazuje samo izabrani datum — oboji **ceo period
 * pokrića**. Kad se izabere 7 dana, vidi se tačno koji dani su pokriveni.
 * Podrazumevani MUI kalendar to ne radi, pa se dan iscrtava sopstvenom
 * komponentom; ponašanje (tastatura, ARIA, fokus) ostaje iz `PickerDay`.
 */

export interface CoverageDayProps extends PickerDayProps {
  coverageStart?: Date | undefined
  coverageEnd?: Date | undefined
}

export function CoverageDay({ coverageStart, coverageEnd, ...props }: CoverageDayProps) {
  const { day, selected, outsideCurrentMonth } = props
  const inCoverage =
    !selected &&
    !outsideCurrentMonth &&
    coverageStart != null &&
    coverageEnd != null &&
    day > coverageStart &&
    day <= coverageEnd

  return (
    <PickerDay
      {...props}
      // Prototip ne obeležava današnji dan. Umesto nadmetanja u specifičnosti
      // sa MUI stilom, priznak se jednostavno ne prosleđuje.
      today={false}
      sx={[
        {
          width: 36,
          height: 36,
          margin: 0,
          // Prototip koristi blago zaobljen kvadrat, ne krug.
          borderRadius: '9px',
          fontSize: 14,
          fontWeight: 400,
          fontVariantNumeric: 'tabular-nums',
          transition: 'background .16s ease',
          '&.Mui-selected': {
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            fontWeight: 700,
            '&:hover, &:focus': { bgcolor: 'primary.main' },
          },
          '&.Mui-disabled': { color: 'line.strong' },
        },
        inCoverage && {
          bgcolor: 'tint.bg',
          color: 'tint.text',
          fontWeight: 600,
          '&:hover': { bgcolor: 'tint.bg' },
        },
      ]}
    />
  )
}

/** Legenda ispod mreže dana — objašnjava dve boje. */
export function CoverageLegend({ className }: { className?: string }) {
  return (
    <Stack
      className={className}
      direction="row"
      sx={{
        alignItems: 'center',
        gap: 1.75,
        px: 0.5,
        pt: 1.25,
        borderTop: '1px solid',
        borderColor: 'line.soft',
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.75 }}>
        <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: 'primary.main' }} />
        <Typography variant="caption" sx={{ color: 'ink.4' }}>
          {messages.dates.legendStart}
        </Typography>
      </Stack>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.75 }}>
        <Box
          sx={{
            width: 10,
            height: 10,
            borderRadius: '3px',
            bgcolor: 'tint.bg',
            border: '1px solid',
            borderColor: 'tint.line',
          }}
        />
        <Typography variant="caption" sx={{ color: 'ink.4' }}>
          {messages.dates.legendCovered}
        </Typography>
      </Stack>
    </Stack>
  )
}

/**
 * Zaglavlje sa strelicom levo, nazivom meseca u sredini i strelicom desno.
 * MUI podrazumevano gura obe strelice desno, što prototip nije imao.
 */
export function CoverageCalendarHeader({
  currentMonth,
  onMonthChange,
  minDate,
}: {
  currentMonth: Date
  onMonthChange: (date: Date) => void
  minDate?: Date
}) {
  const shift = (months: number) => addMonths(startOfMonth(currentMonth), months)
  const previous = shift(-1)
  const atLowerBound = minDate != null && previous < startOfMonth(minDate)

  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 1.25 }}>
      <IconButton
        aria-label={messages.dates.previousMonth}
        disabled={atLowerBound}
        onClick={() => onMonthChange(previous)}
        sx={arrowSx}
      >
        <ChevronLeft size={16} strokeWidth={2.2} />
      </IconButton>
      <Typography variant="subtitle1" sx={{ flex: 1, textAlign: 'center' }}>
        {format(currentMonth, 'LLLL yyyy', { locale: LOCALE })}
      </Typography>
      <IconButton
        aria-label={messages.dates.nextMonth}
        onClick={() => onMonthChange(shift(1))}
        sx={arrowSx}
      >
        <ChevronRight size={16} strokeWidth={2.2} />
      </IconButton>
    </Stack>
  )
}

const arrowSx = {
  width: 32,
  height: 32,
  flex: 'none',
  border: '1px solid',
  borderColor: 'line.strong',
  borderRadius: '9px',
  color: 'text.secondary',
  // Isti topao nagoveštaj kao na poljima i karticama, ne crna linija.
  '&:hover': { borderColor: 'tint.line' },
  '&.Mui-disabled': { opacity: 0.35 },
} as const

/** Jednoslovne oznake dana, poređane po `Date.getDay()` (0 = nedelja). */
const WEEKDAY_INITIALS = ['N', 'P', 'U', 'S', 'Č', 'P', 'S'] as const

export function weekdayInitial(date: Date): string {
  return WEEKDAY_INITIALS[date.getDay()] ?? ''
}

/**
 * Zbijanje podrazumevanog MUI kalendara na gustinu prototipa:
 * ćelije 36px, razmak 2px, bez prekidača za godinu.
 */
export const compactCalendarSx = {
  // Legenda dolazi iz `actionBar` slota, koji MUI podrazumevano stavlja iznad
  // sadržaja; ovde se raspored svodi na kolonu sa legendom na dnu.
  '& .MuiPickersLayout-root': { display: 'flex', flexDirection: 'column', minWidth: 0 },
  '& .MuiPickersLayout-contentWrapper': { order: 1 },
  '& .MuiPickersLayout-actionBar': { order: 2, p: 0 },

  '& .MuiDateCalendar-root': {
    width: 'auto',
    // MUI drži fiksnu visinu od 336px; ovde visina prati šest redova.
    height: 'auto',
    maxHeight: 'none',
    m: 0,
    overflow: 'visible',
  },

  '& .MuiDayCalendar-header, & .MuiDayCalendar-weekContainer': {
    justifyContent: 'space-between',
    gap: '2px',
    m: 0,
  },
  '& .MuiDayCalendar-weekDayLabel': {
    width: 36,
    height: 'auto',
    m: 0,
    pb: 0.5,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    color: 'ink.5',
  },
  // Šest redova od 36px + razmaci; bez ovoga MUI drži podrazumevanu visinu.
  /**
   * Mreža uvek ima šest redova (`fixedWeekNumber`), pa je visina tačno
   * 6×36px + 5 razmaka. Ne sme „auto" — MUI tokom prelaza meseca pozicionira
   * mesec apsolutno, pa bi se kontejner srušio na nulu.
   */
  '& .MuiPickersSlideTransition-root, & .MuiDayCalendar-slideTransition': {
    height: 6 * 36 + 5 * 2,
    minHeight: 6 * 36 + 5 * 2,
    overflowX: 'visible',
  },
} as const
