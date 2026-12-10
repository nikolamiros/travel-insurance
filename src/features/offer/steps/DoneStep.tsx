import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Link from '@mui/material/Link'
import { Check } from 'lucide-react'

import { ZONE_NAMES } from '@/domain/countries'
import { formatRange } from '@/domain/dates'
import { messages } from '@/shared/i18n/messages'
import { QrCode } from '@/shared/components/QrCode'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'
import { planName, travelerCountLabel } from '../summary'

const t = messages.done

export function DoneStep({ policyNumber }: { policyNumber: string }) {
  const { state, startDate, endDate } = useOffer()
  const dispatch = useOfferDispatch()

  const holderName = `${state.holder.name} ${state.holder.surname}`.trim()
  // Do izdate polise zona je davno izabrana; prazan niz je samo ustupak tipu.
  const zoneName = state.zone ? ZONE_NAMES[state.zone] : ''

  const cardRows = [
    { key: 'insured', label: t.insured, value: holderName || t.insuredFallback },
    { key: 'period', label: t.period, value: formatRange(startDate, endDate) },
    {
      key: 'zone',
      label: t.zoneAndTravelers,
      value: `${zoneName} · ${travelerCountLabel(state.travelers.length)}`,
    },
  ]

  return (
    <Stack
      spacing={3}

      sx={[
        { alignItems: 'center' },
        (theme) => ({
          textAlign: 'center',
          pt: 3,
          animation: `rise .45s ${theme.easing.standard} both`,
        }),
      ]}
    >
      <Box
        sx={(theme) => ({
          width: 72,
          height: 72,
          borderRadius: '999px',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          display: 'grid',
          placeItems: 'center',
          animation: `pop .5s ${theme.easing.pop} both`,
          boxShadow:
            '0 12px 30px -10px color-mix(in oklab, var(--mui-palette-primary-main) 60%, transparent)',
        })}
      >
        <Check size={32} strokeWidth={3} />
      </Box>

      <Stack spacing={1}>
        {/* Vizuelno najveći naslov, ali `h2` u strukturi: `h1` je naziv proizvoda u zaglavlju. */}
        <Typography variant="h1" component="h2">
          {t.title}
        </Typography>
        <Typography variant="body1" sx={{ color: 'ink.3' }}>
          {t.body(state.holder.email || t.emailFallback)}
        </Typography>
      </Stack>

      <Box
        sx={(theme) => ({
          position: 'relative',
          width: '100%',
          maxWidth: 420,
          borderRadius: 3,
          overflow: 'hidden',
          textAlign: 'left',
          color: '#FFFFFF',
          animation: `rise .55s ${theme.easing.pop} .1s both`,
          background:
            'linear-gradient(152deg, color-mix(in oklab, var(--mui-palette-primary-main) 92%, #000) 0%, var(--mui-palette-primary-main) 55%, color-mix(in oklab, var(--mui-palette-primary-main) 82%, #FFF) 100%)',
          boxShadow:
            '0 20px 50px -18px color-mix(in oklab, var(--mui-palette-primary-main) 65%, transparent)',
        })}
      >
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: '40%',
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.22), transparent)',
            animation: 'sheen 2.6s cubic-bezier(.4,0,.2,1) .5s both',
            pointerEvents: 'none',
          }}
        />
        <Stack spacing={2.5} sx={{ position: 'relative', p: 2.75 }}>
          <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1.75 }}>
            <Box sx={{ flex: 1 }}>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  opacity: 0.72,
                }}
              >
                {t.policyLabel}
              </Typography>
              <Typography variant="h3">
                {planName(state.plan)}
              </Typography>
            </Box>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                bgcolor: 'rgba(255,255,255,.18)',
                borderRadius: '999px',
                px: 1.375,
                py: 0.75,
              }}
            >
              {t.active}
            </Typography>
          </Stack>

          <Stack direction="row" sx={{ alignItems: 'flex-end', gap: 2.25 }}>
            <Stack spacing={1.625} sx={{ flex: 1, minWidth: 0 }}>
              {cardRows.map((row) => (
                <Box key={row.key} sx={{ minWidth: 0 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: '0.09em',
                      textTransform: 'uppercase',
                      opacity: 0.66,
                      display: 'block',
                    }}
                  >
                    {row.label}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {row.value}
                  </Typography>
                </Box>
              ))}
            </Stack>
            <QrCode seed={0x9e37} />
          </Stack>

          <Stack
            direction="row"

            sx={[
              { alignItems: 'center', gap: 1.25 },
              { pt: 1.875, borderTop: '1px solid rgba(255,255,255,.22)' },
            ]}
          >
            <Typography variant="caption" sx={{ flex: 1, opacity: 0.78 }}>
              {t.scanHint}
            </Typography>
            <Typography
              variant="subtitle2"
              sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
            >
              {policyNumber}
            </Typography>
          </Stack>
        </Stack>
      </Box>

      <Stack spacing={1.125} sx={{ width: '100%', maxWidth: 420 }}>
        <Button
          variant="contained"
          size="large"
          sx={{
            bgcolor: 'text.primary',
            color: 'background.default',
            '&:hover': { bgcolor: 'text.primary' },
          }}
        >
          {t.downloadPdf}
        </Button>
        <Button
          variant="outlined"
          size="large"
          sx={{ borderColor: 'line.strong', color: 'text.primary' }}
        >
          {t.saveToWallet}
        </Button>
        <Link
          href={`tel:${messages.app.assistancePhone.replace(/\s/g, '')}`}
          sx={{ textAlign: 'center', py: 1.75, fontSize: 14, color: 'ink.3' }}
        >
          {messages.app.assistanceLabel} · {messages.app.assistancePhone}
        </Link>
        <Button onClick={() => dispatch({ type: 'restart' })} sx={{ color: 'ink.5', fontSize: 14 }}>
          {t.newPolicy}
        </Button>
      </Stack>
    </Stack>
  )
}
