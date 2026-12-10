import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ChevronLeft, ChevronRight, Check } from 'lucide-react'

import { AnimatedAmount } from '@/shared/components/AnimatedAmount'
import { messages } from '@/shared/i18n/messages'
import { LINE_HEIGHT_PROSE } from '@/shared/theme/tokens'
import { useOffer } from './state/OfferProvider'
import { buildSummaryRows } from './summary'
import type { CtaState } from './useWizardNavigation'

const t = messages.summary

export function SummaryAside({
  cta,
  onNext,
  onBack,
}: {
  cta: CtaState
  onNext: () => void
  onBack: () => void
}) {
  const { state, step, offer, startDate, endDate } = useOffer()
  const rows = buildSummaryRows(state, startDate, endDate)

  return (
    /*
      Sažetak se drži uz vrh, ali nikad ne prelazi visinu ekrana — inače bi na
      dugom prvom koraku dugme „Nastavite" ostalo iznad vidnog polja i korisnik
      bi morao da skroluje nazad gore da bi nastavio.

      Kada nema dovoljno mesta, skupljaju se **redovi sažetka**; iznos i dugme su
      izvan tog dela pa ostaju vidljivi u svakom trenutku.
    */
    <Stack
      component="aside"
      spacing={1.75}
      sx={{ position: 'sticky', top: 24, maxHeight: 'calc(100dvh - 48px)' }}
    >
      <Paper
        sx={(theme) => ({
          borderRadius: `${theme.radius.aside}px`,
          p: 2.75,
          boxShadow: theme.layer.aside,
          display: 'flex',
          minHeight: 0,
        })}
      >
        <Stack spacing={2.25} sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
          {/*
            Naslov cele kartice, ne oznaka grupe kontrola — dok su oznake grupa
            bile verzal, i ovaj je bio verzal; sada nosi težinu naslova.
          */}
          <Typography variant="h4" component="h2" sx={{ fontWeight: 700 }}>
            {t.asideTitle}
          </Typography>

          <Box sx={{ overflowY: 'auto', minHeight: 0 }}>
            {rows.map((row) => (
              <Stack
                key={row.key}
                direction="row"

                sx={[
                  { alignItems: 'baseline', gap: 1.5 },
                  { py: 1.125, borderBottom: '1px solid', borderColor: 'line.soft' },
                ]}
              >
                <Typography variant="subtitle2" sx={{ flex: 1, color: 'ink.4', fontWeight: 400 }}>
                  {row.label}
                </Typography>
                <Typography variant="subtitle2" sx={{ textAlign: 'right' }}>
                  {row.value}
                </Typography>
              </Stack>
            ))}
          </Box>

          {/*
            Dok paket nije izabran nema šta da se prikaže kao iznos — cena bi
            se računala iz vrednosti koju korisnik nije birao i skočila bi čim
            je izabere. Prazno mesto se čita kao greška, pa izostanak cene
            stoji ispisan.
          */}
          {state.plan === null ? (
            <Typography
              variant="subtitle2"
              sx={{ color: 'ink.4', fontWeight: 400, flex: 'none', lineHeight: LINE_HEIGHT_PROSE }}
            >
              {step === 'cover' ? t.premiumNeedsPlan : t.premiumPending}
            </Typography>
          ) : (
            <Stack direction="row" sx={{ alignItems: 'flex-end', gap: 1.25, flex: 'none' }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle2" sx={{ color: 'ink.4', fontWeight: 400 }}>
                  {t.totalWithTax}
                </Typography>
                <Typography variant="caption" sx={{ color: 'ink.5' }}>
                  {t.discountIncluded}
                </Typography>
              </Box>
              <Stack direction="row" sx={{ alignItems: 'baseline', gap: 0.625 }}>
                <Typography variant="amountLg" sx={{ color: 'primary.main' }}>
                  <AnimatedAmount value={offer.total} />
                </Typography>
                <Typography variant="subtitle2" sx={{ color: 'ink.4' }}>
                  {messages.app.currency}
                </Typography>
              </Stack>
            </Stack>
          )}

          <Stack spacing={1} sx={{ flex: 'none' }}>
            <Button
              variant="contained"
              size="large"
              onClick={onNext}
              loading={cta.loading}
              endIcon={cta.showArrow ? <ChevronRight size={16} strokeWidth={2.4} /> : null}
              sx={(theme) => ({
                minHeight: 60,
                animation: state.rejectedAttempts
                  ? `shake .32s ${theme.easing.shake} ${state.rejectedAttempts}`
                  : 'none',
              })}
            >
              {cta.label}
            </Button>
            {cta.note && (
              <Typography variant="caption" sx={{ textAlign: 'center', color: 'ink.5' }}>
                {cta.note}
              </Typography>
            )}
            {cta.canGoBack && (
              <Button
                onClick={onBack}
                startIcon={<ChevronLeft size={15} strokeWidth={2.2} />}
                sx={{ minHeight: 44, color: 'ink.3', '&:hover': { color: 'text.primary' } }}
              >
                {messages.nav.backLong}
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>

      {/*
        Poverenje je prijatan dodatak, ne obavezan. Na niskom ekranu se sklanja
        da bi prostor dobili iznos i dugme, koji moraju ostati vidljivi.
      */}
      <Stack
        spacing={1.25}
        sx={{ px: 0.75, flex: 'none', '@media (max-height: 820px)': { display: 'none' } }}
      >
        {messages.trust.map((item) => (
          <Stack key={item} direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
            <Box aria-hidden sx={{ color: 'tint.line', display: 'flex' }}>
              <Check size={13} strokeWidth={2.6} />
            </Box>
            <Typography variant="caption" sx={{ color: 'ink.4' }}>
              {item}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  )
}
