import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import FormLabel from '@mui/material/FormLabel'
import Paper from '@mui/material/Paper'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { Minus, Plus, User, Users, type LucideIcon } from 'lucide-react'

import { formatRsd } from '@/domain/money'
import { FAMILY_LIMITS } from '@/domain/pricing'
import {
  AGE_BANDS,
  PACKAGE_TYPES,
  type AgeBand,
  type PackageType,
  type TravelerRole,
} from '@/domain/types'
import { messages } from '@/shared/i18n/messages'
import { LINE_HEIGHT_PROSE } from '@/shared/theme/tokens'
import { SectionLabel } from '@/shared/components/SectionLabel'
import { RadioTile } from '@/shared/components/RadioCard'
import { Dropdown } from '@/shared/components/Dropdown'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'
import { adultsOf, childrenOf } from '../state/offerReducer'

const t = messages.travelers
/** Vrsta paketa i uslov porodične polise i dalje žive uz prvi korak. */
const packageMessages = messages.dates

/*
  Jedini izbor na prvom koraku sa ikonicama: ljudi se prepoznaju brže od reči
  „individualno" i „porodično". Ostali izbori su ili sami po sebi jasni (broj
  dana), ili već imaju svoj znak (zone: EU / SV / SAD).
*/
const PACKAGE_ICONS: Record<PackageType, LucideIcon> = {
  individual: User,
  family: Users,
}

export function TravelersStep() {
  const { state } = useOffer()
  const dispatch = useOfferDispatch()

  return (
    <Stack spacing={2.5}>
      {/*
        Vrsta paketa stoji uz sastav putnika, a ne uz datume: to je isto pitanje
        („ko putuje?") i određuje koliko putnika polisa može da obuhvati.
      */}
      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.panel}px`,
          p: 2.25,
          boxShadow: theme.layer.card,
        })}
      >
        <FormControl sx={{ width: '100%' }}>
          <FormLabel id="package-type-label" sx={{ mb: 1.25 }}>
            <SectionLabel>{packageMessages.packageLabel}</SectionLabel>
          </FormLabel>
          <RadioGroup
            aria-labelledby="package-type-label"
            value={state.packageType}
            onChange={(_, value) =>
              dispatch({ type: 'setPackageType', packageType: value as PackageType })
            }
            sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}
          >
            {PACKAGE_TYPES.map((pkg) => {
              const Icon = PACKAGE_ICONS[pkg]
              const selected = state.packageType === pkg
              return (
                <RadioTile key={pkg} value={pkg} selected={selected}>
                  <Stack direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
                    <Box
                      aria-hidden
                      sx={{
                        display: 'flex',
                        flex: 'none',
                        color: selected ? 'primary.main' : 'ink.4',
                        transition: 'color .18s ease',
                      }}
                    >
                      <Icon size={20} strokeWidth={1.9} />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle1">
                        {packageMessages.packages[pkg].label}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: 'ink.4', display: 'block', lineHeight: LINE_HEIGHT_PROSE }}
                      >
                        {packageMessages.packages[pkg].desc}
                      </Typography>
                    </Box>
                  </Stack>
                </RadioTile>
              )
            })}
          </RadioGroup>
        </FormControl>
      </Paper>

      {/* Porodica se popunjava brojačima, individualna jednim izborom godina. */}
      {state.packageType === 'family' ? <FamilyTravelers /> : <SingleTraveler />}
    </Stack>
  )
}

/** Individualna polisa — jedan putnik, samo starosna grupa. */
function SingleTraveler() {
  const { state, offer } = useOffer()
  const dispatch = useOfferDispatch()
  const traveler = state.travelers[0]
  if (!traveler) return null
  const showPrice = state.plan !== null

  return (
    <Stack spacing={1.75}>
      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.panel}px`,
          p: 2.25,
          boxShadow: theme.layer.card,
        })}
      >
        <Stack spacing={1.25}>
          <Stack direction="row" sx={{ alignItems: 'baseline', gap: 1 }}>
            <SectionLabel id="single-age-label" sx={{ flex: 1 }}>
              {t.ageGroupLabel}
            </SectionLabel>
            {showPrice && (
              <Typography variant="subtitle2" sx={{ color: 'ink.4' }}>
                {formatRsd(offer.perTravelerNet[0] ?? 0)}
              </Typography>
            )}
          </Stack>
          <AgeChoice
            value={traveler.age}
            labelledBy="single-age-label"
            onChange={(age) => dispatch({ type: 'setTravelerAge', id: traveler.id, age })}
          />
        </Stack>
      </Paper>

      <Typography
        variant="subtitle2"
        sx={{ color: 'ink.4', fontWeight: 400, px: 0.5, lineHeight: LINE_HEIGHT_PROSE }}
      >
        {t.note}
      </Typography>
    </Stack>
  )
}

/** Porodična polisa — brojači za odrasle i decu, godine samo za odrasle. */
function FamilyTravelers() {
  const { state, offer } = useOffer()
  const dispatch = useOfferDispatch()

  const adults = adultsOf(state.travelers)
  const children = childrenOf(state.travelers)
  /*
    Na prvom koraku paket još nije izabran, pa bi iznos po putniku bio izračunat
    iz `PLAN_BEFORE_CHOICE` — broj koji ne odgovara ničemu što je korisnik
    birao. Kad se sa drugog koraka vrati nazad, paket postoji i iznos je tačan.
  */
  const showPrices = state.plan !== null
  const priceOf = (id: string) =>
    offer.perTravelerNet[state.travelers.findIndex((x) => x.id === id)] ?? 0

  return (
    <Stack spacing={1.75}>
      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.panel}px`,
          p: 2.25,
          boxShadow: theme.layer.card,
        })}
      >
        <Stack spacing={2.25}>
          <Stack direction="row" sx={{ gap: 1.5, flexWrap: 'wrap' }}>
            <Counter
              label={t.adultCountLabel}
              value={adults.length}
              limits={FAMILY_LIMITS.adults}
              onChange={(count) => dispatch({ type: 'setFamilyCount', role: 'adult', count })}
            />
            <Counter
              label={t.childCountLabel}
              value={children.length}
              limits={FAMILY_LIMITS.children}
              onChange={(count) => dispatch({ type: 'setFamilyCount', role: 'child', count })}
            />
          </Stack>

          {adults.map((traveler, index) => {
            const labelId = `adult-${traveler.id}-age`
            return (
              <Stack key={traveler.id} spacing={1}>
                <Stack direction="row" sx={{ alignItems: 'baseline', gap: 1 }}>
                  <SectionLabel id={labelId} sx={{ flex: 1 }}>
                    {t.adult(index + 1)}
                  </SectionLabel>
                  {showPrices && (
                    <Typography variant="subtitle2" sx={{ color: 'ink.4' }}>
                      {formatRsd(priceOf(traveler.id))}
                    </Typography>
                  )}
                </Stack>
                <AgeChoice
                  value={traveler.age}
                  labelledBy={labelId}
                  onChange={(age) => dispatch({ type: 'setTravelerAge', id: traveler.id, age })}
                />
              </Stack>
            )
          })}

          {/* Deca nemaju izbor godina — po uslovima su uvek do 18. */}
          {children.map((traveler, index) => (
            <Stack
              key={traveler.id}
              direction="row"
              sx={{ alignItems: 'baseline', gap: 1, py: 0.25 }}
            >
              <Typography variant="subtitle1" sx={{ flex: 'none' }}>
                {t.child(index + 1)}
              </Typography>
              <Typography variant="caption" sx={{ flex: 1, color: 'ink.4' }}>
                {t.childAgeNote}
              </Typography>
              {showPrices && (
                <Typography variant="subtitle2" sx={{ color: 'ink.4' }}>
                  {formatRsd(priceOf(traveler.id))}
                </Typography>
              )}
            </Stack>
          ))}
        </Stack>
      </Paper>

      <Typography
        variant="subtitle2"
        sx={{ color: 'ink.4', fontWeight: 400, px: 0.5, lineHeight: LINE_HEIGHT_PROSE }}
      >
        {messages.dates.familyNote}
      </Typography>
    </Stack>
  )
}

interface CounterProps {
  label: string
  value: number
  limits: { min: number; max: number }
  onChange: (count: number) => void
}

/** Brojač sa −/+, kao na pravom sajtu. */
function Counter({ label, value, limits, onChange }: CounterProps) {
  const buttonSx = {
    width: 34,
    height: 34,
    flex: 'none',
    border: '1px solid',
    borderColor: 'line.strong',
    borderRadius: 2,
    color: 'primary.main',
    '&.Mui-disabled': { color: 'ink.5' },
  } as const

  return (
    <Stack spacing={1} sx={{ flex: '1 1 160px', minWidth: 0 }}>
      <SectionLabel component="span" id={`${label}-label`}>
        {label}
      </SectionLabel>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
        <IconButton
          aria-label={t.decrement(label)}
          disabled={value <= limits.min}
          onClick={() => onChange(value - 1)}
          sx={buttonSx}
        >
          <Minus size={15} strokeWidth={2.4} />
        </IconButton>
        <Typography
          aria-live="polite"
          sx={{
            flex: 1,
            textAlign: 'center',
            fontSize: 17,
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {value}
        </Typography>
        <IconButton
          aria-label={t.increment(label)}
          disabled={value >= limits.max}
          onClick={() => onChange(value + 1)}
          sx={buttonSx}
        >
          <Plus size={15} strokeWidth={2.4} />
        </IconButton>
      </Stack>
    </Stack>
  )
}

interface AgeChoiceProps {
  value: AgeBand
  /** `id` naslova sekcije — služi kao oznaka i listi i grupi dugmadi. */
  labelledBy: string
  onChange: (age: AgeBand) => void
}

/**
 * Pet starosnih grupa: na telefonu padajuća lista jer nazivi ne staju u mrežu,
 * na širem ekranu preklopna dugmad da izbor bude vidljiv bez otvaranja.
 */
function AgeChoice({ value, labelledBy, onChange }: AgeChoiceProps) {
  return (
    <>
      <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
        <Dropdown
          labelledBy={labelledBy}
          value={value}
          options={AGE_BANDS.map((band) => ({ value: band, label: t.ageOptions[band] }))}
          onChange={onChange}
        />
      </Box>

      <ToggleButtonGroup
        exclusive
        value={value}
        onChange={(_, age: AgeBand | null) => {
          if (age) onChange(age)
        }}
        aria-labelledby={labelledBy}
        sx={{
          display: { xs: 'none', sm: 'grid' },
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 0.875,
        }}
      >
        {AGE_BANDS.map((band) => (
          <ToggleButton key={band} value={band} sx={{ minHeight: 46, fontSize: 14 }}>
            {t.ageLabels[band]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </>
  )
}

export type { TravelerRole }
