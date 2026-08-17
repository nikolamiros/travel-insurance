import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import FormHelperText from '@mui/material/FormHelperText'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import Autocomplete from '@mui/material/Autocomplete'
import { Search } from 'lucide-react'

import { COUNTRIES, ZONE_DESCRIPTIONS, ZONE_NAMES, ZONE_SHORT } from '@/domain/countries'
import { ZONES, type Country } from '@/domain/types'
import { messages } from '@/shared/i18n/messages'
import { LINE_HEIGHT_PROSE } from '@/shared/theme/tokens'
import { SectionLabel } from '@/shared/components/SectionLabel'
import { RadioCard } from '@/shared/components/RadioCard'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'

const t = messages.dates

/** Gde se putuje — zona pokrića. Svrha putovanja je u `PurposeField`. */
export function ZoneStep() {
  const { state } = useOffer()
  const dispatch = useOfferDispatch()
  const [searchOpen, setSearchOpen] = useState(false)
  const zoneError = state.showErrors && state.zone === null

  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25} id="field-zone">
        <Stack direction="row" sx={{ alignItems: 'baseline', gap: 1.25 }}>
          <SectionLabel sx={{ flex: 1 }} id="zone-label">
            {t.zoneLabel}
          </SectionLabel>
          <Button
            onClick={() => setSearchOpen((open) => !open)}
            aria-expanded={searchOpen}
            startIcon={<Search size={14} strokeWidth={2.2} />}
            sx={{
              borderRadius: '999px',
              border: '1.5px solid',
              borderColor: searchOpen ? 'primary.main' : 'tint.line',
              bgcolor: searchOpen ? 'tint.bg' : 'transparent',
              color: 'primary.main',
              px: 1.75,
              py: 1,
              fontSize: 13,
            }}
          >
            {searchOpen ? t.searchClose : t.searchOpen}
          </Button>
        </Stack>

        {searchOpen && (
          <Autocomplete<Country>
            options={[...COUNTRIES]}
            autoHighlight
            openOnFocus
            groupBy={(option) => ZONE_NAMES[option.zone]}
            getOptionLabel={(option) => option.name}
            noOptionsText={t.searchEmpty}
            onChange={(_, country) => {
              if (country) {
                dispatch({ type: 'setZone', zone: country.zone })
                setSearchOpen(false)
              }
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchAriaLabel}
              />
            )}
            renderOption={(props, option) => {
              const { key, ...rest } = props
              return (
                <Box component="li" key={key} {...rest} sx={{ gap: 1.5 }}>
                  <Chip
                    label={option.code}
                    size="small"
                    sx={{
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      fontSize: 11,
                      borderRadius: 1,
                    }}
                  />
                  <Typography variant="body1" sx={{ flex: 1 }}>
                    {option.name}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 600,
                      color: 'primary.main',
                      bgcolor: 'tint.bg',
                      borderRadius: '999px',
                      px: 1.25,
                      py: 0.5,
                    }}
                  >
                    {ZONE_NAMES[option.zone]}
                  </Typography>
                </Box>
              )
            }}
            sx={(theme) => ({ animation: `drop .2s ${theme.easing.standard} both` })}
          />
        )}

        <RadioGroup
          aria-labelledby="zone-label"
          {...(zoneError ? { 'aria-describedby': 'zone-error' } : {})}
          value={state.zone ?? ''}
          onChange={(_, value) =>
            dispatch({ type: 'setZone', zone: value as (typeof ZONES)[number] })
          }
          sx={{ gap: 1.25 }}
        >
          {ZONES.map((zone) => (
            <RadioCard key={zone} value={zone} selected={state.zone === zone}>
              <Stack direction="row" sx={{ alignItems: 'center', gap: 1.75 }}>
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
                    bgcolor: state.zone === zone ? 'primary.main' : 'surfaceSubtle',
                    color: state.zone === zone ? 'primary.contrastText' : 'ink.4',
                  }}
                >
                  {ZONE_SHORT[zone]}
                </Box>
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

        {zoneError && (
          <FormHelperText
            id="zone-error"
            error
            sx={(theme) => ({
              mt: 0.5,
              animation: `drop .24s ${theme.easing.standard} both`,
            })}
          >
            {t.zoneRequired}
          </FormHelperText>
        )}
      </Stack>

    </Stack>
  )
}
