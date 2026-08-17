import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { Lock } from 'lucide-react'

import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { BRAND_LABELS, cvvLength, detectBrand, formatCardNumber, formatExpiry } from '@/domain/card'
import { cardSchema, type CardDetails, type CardField } from '@/domain/schemas/card'
import { formatRsd } from '@/domain/money'
import type { Money } from '@/domain/money'
import { digitsOnly } from '@/domain/validation'
import { messages } from '@/shared/i18n/messages'

const t = messages.sheet.card

const EMPTY: CardDetails = { number: '', expiry: '', cvv: '', holderName: '' }

export function CardForm({
  amount,
  onSubmit,
}: {
  amount: Money
  onSubmit: (card: CardDetails) => void
}) {
  /*
    Zatvorena forma koja se predaje kao celina — tu React Hook Form zarađuje
    svoje mesto: nema `value`/`onChange` po polju, nema ručnog brojanja pokušaja
    i nema ručnog pomeranja fokusa na prvu grešku.

    `mode: 'onSubmit'` je namerno: greške se pojavljuju tek kad se pritisne
    „Platite", isto kao u čarobnjaku. `reValidateMode` ostaje podrazumevani, pa
    posle prve predaje polje prestaje da bude crveno čim se popravi.
  */
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, submitCount, isValid },
  } = useForm<CardDetails>({
    defaultValues: EMPTY,
    resolver: zodResolver(cardSchema()),
    mode: 'onSubmit',
  })

  // Izdavalac se prepoznaje dok se kuca — od njega zavisi dužina CVV-a i oznaka.
  const brand = detectBrand(watch('number'))

  // Podrhtavanje na svaki odbijen pokušaj; `submitCount` raste i kad je forma
  // neispravna, pa zamenjuje ručni brojač.
  const rejectedAttempts = isValid ? 0 : submitCount

  const fieldProps = (field: CardField) => ({
    error: Boolean(errors[field]),
    helperText: errors[field]?.message ?? ' ',
  })

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"

        sx={[
          { alignItems: 'center', gap: 1.5 },
          (theme) => ({
            px: 2,
            py: 1.75,
            borderRadius: `${theme.radius.card}px`,
            bgcolor: 'tint.bg',
          }),
        ]}
      >
        <Typography variant="subtitle2" sx={{ flex: 1, color: 'tint.text', fontWeight: 400 }}>
          {t.amountLabel}
        </Typography>
        <Typography variant="amountMd" sx={{ color: 'primary.main' }}>
          {formatRsd(amount)}
        </Typography>
      </Stack>

      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.panel}px`,
          p: 2.25,
          boxShadow: theme.layer.card,
        })}
      >
        <Stack spacing={0.5}>
          <Controller
            control={control}
            name="number"
            render={({ field }) => (
              <TextField
                {...fieldProps('number')}
                value={field.value}
                onChange={(e) => field.onChange(formatCardNumber(e.target.value))}
                onBlur={field.onBlur}
                inputRef={field.ref}
                label={t.number}
                placeholder={t.numberPlaceholder}
                autoComplete="cc-number"
                slotProps={{
                  htmlInput: { inputMode: 'numeric', style: { letterSpacing: '0.04em' } },
                  input: {
                    endAdornment: brand ? (
                      <InputAdornment position="end">
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            color: 'ink.3',
                          }}
                        >
                          {BRAND_LABELS[brand]}
                        </Typography>
                      </InputAdornment>
                    ) : null,
                  },
                }}
              />
            )}
          />

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
            <Controller
              control={control}
              name="expiry"
              render={({ field }) => (
                <TextField
                  {...fieldProps('expiry')}
                  value={field.value}
                  onChange={(e) => field.onChange(formatExpiry(e.target.value))}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  label={t.expiry}
                  placeholder={t.expiryPlaceholder}
                  autoComplete="cc-exp"
                  slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                />
              )}
            />
            <Controller
              control={control}
              name="cvv"
              render={({ field }) => (
                <TextField
                  {...fieldProps('cvv')}
                  value={field.value}
                  onChange={(e) =>
                    field.onChange(digitsOnly(e.target.value).slice(0, cvvLength(brand)))
                  }
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  label={t.cvv}
                  placeholder={t.cvvPlaceholder}
                  type="password"
                  autoComplete="cc-csc"
                  slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                />
              )}
            />
          </Box>

          <Controller
            control={control}
            name="holderName"
            render={({ field }) => (
              <TextField
                {...fieldProps('holderName')}
                {...field}
                label={t.holder}
                placeholder={t.holderPlaceholder}
                autoComplete="cc-name"
                slotProps={{ htmlInput: { style: { textTransform: 'uppercase' } } }}
              />
            )}
          />
        </Stack>
      </Paper>

      <Stack
        direction="row"
        sx={[
          { alignItems: 'center', gap: 1.25 },
          { px: 0.5, color: 'ink.5' },
        ]}
      >
        <Lock size={17} strokeWidth={1.9} />
        <Typography variant="caption" sx={{ flex: 1, color: 'ink.4' }}>
          {t.security}
        </Typography>
      </Stack>

      <Button
        variant="contained"
        size="large"
        onClick={handleSubmit(onSubmit)}
        sx={(theme) => ({
          minHeight: 58,
          animation: rejectedAttempts
            ? `shake .32s ${theme.easing.shake} ${rejectedAttempts}`
            : 'none',
        })}
      >
        {t.submit(formatRsd(amount))}
      </Button>
    </Stack>
  )
}
