import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Checkbox from '@mui/material/Checkbox'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import Link from '@mui/material/Link'
import RadioGroup from '@mui/material/RadioGroup'
import useMediaQuery from '@mui/material/useMediaQuery'

import { formatAmount, formatRsd } from '@/domain/money'
import type { PaymentMethod } from '@/domain/types'
import { messages } from '@/shared/i18n/messages'
import { RadioTile } from '@/shared/components/RadioCard'
import TextField from '@mui/material/TextField'
import { promoDiscountRate } from '@/domain/pricing'
import { SectionLabel } from '@/shared/components/SectionLabel'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'
import { buildSummaryRows } from '../summary'
import { useFocusOnReject } from '../useFocusOnReject'
import { CheckBoxIcon } from './ExtrasStep'

const t = messages.pay
/** Tekstovi promo koda ostaju uz ostatak ponude. */
const promo = messages.dates

const TERMS_FIELD_ID = 'field-terms'

export function PayStep() {
  const { state, offer, startDate, endDate } = useOffer()
  const dispatch = useOfferDispatch()
  // Bočni sažetak već pokriva desktop — na uskim ekranima se ponavlja ovde.
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up('md'))
  const rows = buildSummaryRows(state, startDate, endDate)
  const termsError = state.showErrors && !state.termsAccepted
  // Saglasnost je na dnu dugačkog ekrana — bez odvođenja korisnik vidi samo da
  // se dugme streslo, a poruka ostaje ispod ivice.
  useFocusOnReject(termsError ? `#${TERMS_FIELD_ID}` : null)

  const promoRate = promoDiscountRate(state.promoCode)
  // Greška se prikazuje tek kad je nešto stvarno uneto — prazno polje nije greška.
  const promoTouched = state.promoCode.trim().length > 0

  return (
    <Stack spacing={2.5}>
      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.panel}px`,
          px: 2.25,
          py: 0.5,
          boxShadow: theme.layer.card,
        })}
      >
        {!isDesktop &&
          rows.map((row) => (
            <Stack
              key={row.key}
              direction="row"

              sx={[
                { alignItems: 'center', gap: 1.75 },
                { py: 1.75, borderBottom: '1px solid', borderColor: 'line.soft' },
              ]}
            >
              <Typography variant="body2" sx={{ flex: 1, color: 'ink.4' }}>
                {row.label}
              </Typography>
              <Typography variant="subtitle1" sx={{ textAlign: 'right' }}>
                {row.value}
              </Typography>
            </Stack>
          ))}

        {offer.lines.map((line) => (
          <Stack
            key={line.key}
            direction="row"

            sx={[
              { alignItems: 'baseline', gap: 1.75 },
              { py: 1.625, borderBottom: '1px solid', borderColor: 'line.soft' },
            ]}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                variant="body2"
                sx={{ color: line.kind === 'discount' ? 'primary.main' : 'text.primary' }}
              >
                {line.label}
              </Typography>
              {line.note && (
                <Typography variant="caption" sx={{ color: 'ink.5', display: 'block' }}>
                  {line.note}
                </Typography>
              )}
            </Box>
            <Typography
              variant="subtitle1"
              sx={{
                textAlign: 'right',
                fontVariantNumeric: 'tabular-nums',
                color: line.kind === 'discount' ? 'primary.main' : 'text.primary',
              }}
            >
              {line.kind === 'discount' ? '−' : ''}
              {formatAmount(line.amount)}
            </Typography>
          </Stack>
        ))}

        <Stack direction="row" sx={[{ alignItems: 'baseline', gap: 1.75 }, { py: 2 }]}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {t.totalLabel}
            </Typography>
            <Typography variant="caption" sx={{ color: 'ink.5' }}>
              {t.totalNote}
            </Typography>
          </Box>
          <Typography variant="amountMd" sx={{ color: 'primary.main' }}>
            {formatRsd(offer.total)}
          </Typography>
        </Stack>
      </Paper>

      {/*
        Promo kod stoji uz naplatu, a ne na prvom koraku — kao u svakoj
        prodavnici. Rano postavljen, deluje kao još jedno polje koje treba
        popuniti, iako ga većina korisnika nema.
      */}
      <Stack spacing={1}>
        <SectionLabel component="label" id="promo-label">
          {promo.promoLabel}
        </SectionLabel>
        <TextField
          value={state.promoCode}
          onChange={(e) => dispatch({ type: 'setPromoCode', code: e.target.value })}
          aria-labelledby="promo-label"
          error={promoTouched && !promoRate}
          helperText={
            promoRate > 0
              ? promo.promoApplied(Math.round(promoRate * 100))
              : promoTouched
                ? promo.promoInvalid
                : ' '
          }
          slotProps={{ htmlInput: { autoCapitalize: 'characters', spellCheck: false } }}
        />
      </Stack>

      <FormControl>
        <FormLabel id="payment-method-label" sx={{ mb: 1.25 }}>
          <SectionLabel>{t.methodLabel}</SectionLabel>
        </FormLabel>
        <RadioGroup
          aria-labelledby="payment-method-label"
          value={state.paymentMethod}
          onChange={(_, value) =>
            dispatch({ type: 'setPaymentMethod', method: value as PaymentMethod })
          }
          sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}
        >
          {(['card', 'slip'] as const).map((method) => (
            <RadioTile key={method} value={method} selected={state.paymentMethod === method}>
              <Typography variant="subtitle1">{t.methods[method].label}</Typography>
              <Typography variant="caption" sx={{ color: 'ink.4', display: 'block' }}>
                {t.methods[method].desc}
              </Typography>
            </RadioTile>
          ))}
        </RadioGroup>
      </FormControl>

      <FormControl error={termsError} id={TERMS_FIELD_ID}>
        <FormControlLabel
          control={
            <Checkbox
              checked={state.termsAccepted}
              onChange={(e) => dispatch({ type: 'setTermsAccepted', accepted: e.target.checked })}
              icon={<CheckBoxIcon checked={false} />}
              checkedIcon={<CheckBoxIcon checked />}
              sx={{ alignSelf: 'flex-start', mt: 0.125 }}
            />
          }
          label={
            <Typography
              variant="subtitle2"
              sx={{ color: 'ink.3', fontWeight: 400, lineHeight: 1.5 }}
            >
              {t.termsPrefix}{' '}
              <Link href="#" onClick={(e) => e.preventDefault()}>
                {t.termsGeneral}
              </Link>
              ,{' '}
              <Link href="#" onClick={(e) => e.preventDefault()}>
                {t.termsTravel}
              </Link>{' '}
              {t.termsSuffix}
            </Typography>
          }
          sx={{ m: 0, gap: 1.5, alignItems: 'flex-start' }}
        />
        {termsError && <FormHelperText sx={{ pl: 4.5 }}>{t.termsError}</FormHelperText>}
      </FormControl>
    </Stack>
  )
}
