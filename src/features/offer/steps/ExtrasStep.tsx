import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { Check } from 'lucide-react'

import TextField from '@mui/material/TextField'

import { formatRsd } from '@/domain/money'
import {
  MAX_CANCELLATION_TRIP_PRICE,
  TARIFF,
  cancellationPrice,
  isCancellationAvailable,
} from '@/domain/pricing'
import { messages } from '@/shared/i18n/messages'
import { LINE_HEIGHT_PROSE } from '@/shared/theme/tokens'
import { Dropdown } from '@/shared/components/Dropdown'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'
import { toOfferInput } from '../state/offerReducer'

const t = messages.extras

export function ExtrasStep() {
  const { state } = useOffer()
  const dispatch = useOfferDispatch()

  const input = toOfferInput(state)
  const available = isCancellationAvailable(input)
  const checked = state.cancellationCover && available
  const price = cancellationPrice(input)
  const showErrors = state.showErrors

  // Godišnja polisa isključuje otkaz bez obzira na rok, pa se proverava prva.
  const unavailableReason = available
    ? null
    : input.tripType === 'multi'
      ? t.cancellationUnavailableTripType
      : t.cancellationUnavailableTooLate(TARIFF.cancellationMinLeadDays)

  return (
    <Stack spacing={2.5}>
      <Paper
        component={FormControlLabel}
        disabled={!available}
        control={
          <Checkbox
            checked={checked}
            onChange={(e) => dispatch({ type: 'setCancellationCover', enabled: e.target.checked })}
            icon={<CheckBoxIcon checked={false} />}
            checkedIcon={<CheckBoxIcon checked />}
            sx={{ alignSelf: 'flex-start', mt: 0.25 }}
          />
        }
        label={
          <Stack spacing={0.625}>
            <Stack direction="row" sx={{ alignItems: 'baseline', gap: 1 }}>
              <Typography variant="h4" sx={{ flex: 1 }}>
                {t.cancellationTitle}
              </Typography>
              <Typography variant="subtitle1" sx={{ color: 'primary.main', fontWeight: 700 }}>
                +{formatRsd(price)}
              </Typography>
            </Stack>
            <Typography
              variant="subtitle2"
              sx={{ color: 'ink.3', fontWeight: 400, lineHeight: LINE_HEIGHT_PROSE }}
            >
              {t.cancellationDesc}
            </Typography>
            <Typography variant="caption" sx={{ color: 'ink.5', lineHeight: LINE_HEIGHT_PROSE }}>
              {unavailableReason ?? t.cancellationNote(TARIFF.cancellationMinLeadDays)}
            </Typography>
          </Stack>
        }
        sx={(theme) => ({
          m: 0,
          gap: 1.75,
          alignItems: 'flex-start',
          p: 2.25,
          borderRadius: `${theme.radius.panel}px`,
          border: '1.5px solid',
          borderColor: checked ? 'primary.main' : 'line.strong',
          boxShadow: checked ? theme.layer.selected : theme.layer.card,
          transition: 'all .2s ease',
          opacity: available ? 1 : 0.6,
          '& .MuiFormControlLabel-label': { flex: 1, minWidth: 0 },
        })}
      />

      {/*
        Podaci o aranžmanu se traže tek kad je otkaz izabran. Do tada su tri
        polja koja se većine korisnika uopšte ne tiču.
      */}
      {checked && (
        <Paper
          sx={(theme) => ({
            p: 2.25,
            borderRadius: `${theme.radius.panel}px`,
            boxShadow: theme.layer.card,
            animation: `drop .24s ${theme.easing.standard} both`,
          })}
        >
          <Stack spacing={2}>
            <Dropdown
              label={t.agencyLabel}
              value={state.cancellationAgency}
              options={t.agencies.map((agency) => ({ value: agency, label: agency }))}
              onChange={(value) =>
                dispatch({ type: 'setCancellationField', field: 'cancellationAgency', value })
              }
              error={showErrors && !state.cancellationAgency}
              helperText={showErrors && !state.cancellationAgency ? t.agencyRequired : ' '}
            />

            <TextField
              id="cancellation-contract"
              label={t.contractLabel}
              value={state.cancellationContract}
              onChange={(e) =>
                dispatch({
                  type: 'setCancellationField',
                  field: 'cancellationContract',
                  value: e.target.value,
                })
              }
              error={showErrors && !state.cancellationContract.trim()}
              helperText={showErrors && !state.cancellationContract.trim() ? t.contractRequired : ' '}
            />

            <TextField
              id="cancellation-trip-price"
              label={t.tripPriceLabel}
              value={state.tripPrice === '' ? '' : String(state.tripPrice)}
              onChange={(e) =>
                dispatch({
                  type: 'setCancellationField',
                  field: 'tripPrice',
                  value: e.target.value,
                })
              }
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              error={showErrors && !state.tripPrice}
              helperText={showErrors && !state.tripPrice ? t.tripPriceRequired : ' '}
            />

            <Typography
              variant="caption"
              sx={{ color: 'ink.4', lineHeight: LINE_HEIGHT_PROSE }}
            >
              {t.maxRefundNote(MAX_CANCELLATION_TRIP_PRICE.toLocaleString('sr-RS'))}
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: 'ink.4', lineHeight: LINE_HEIGHT_PROSE }}
            >
              {t.baggageGift}
            </Typography>
          </Stack>
        </Paper>
      )}

      <Paper sx={(theme) => ({ p: 2, borderRadius: `${theme.radius.card}px` })}>
        <Stack spacing={1.5}>
          {messages.trust.map((item) => (
            <Stack key={item} direction="row" sx={{ alignItems: 'center', gap: 1.5 }}>
              <Box
                aria-hidden
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: '999px',
                  bgcolor: 'tint.bg',
                  color: 'primary.main',
                  display: 'grid',
                  placeItems: 'center',
                  flex: 'none',
                }}
              >
                <Check size={14} strokeWidth={2.6} />
              </Box>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {item}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Paper>
    </Stack>
  )
}

/** Kvadratni „check" iz prototipa — Material podrazumevani je vizuelno drugačiji. */
export function CheckBoxIcon({ checked }: { checked: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: 24,
        height: 24,
        borderRadius: 1,
        flex: 'none',
        display: 'grid',
        placeItems: 'center',
        border: '1.5px solid',
        transition: 'all .16s ease',
        borderColor: checked ? 'primary.main' : 'line.strong',
        bgcolor: checked ? 'primary.main' : 'background.paper',
        color: 'primary.contrastText',
      }}
    >
      {checked && <Check size={14} strokeWidth={3} />}
    </Box>
  )
}
