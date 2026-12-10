import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { AnimatedAmount } from '@/shared/components/AnimatedAmount'
import { messages } from '@/shared/i18n/messages'
import { useOffer } from './state/OfferProvider'
import { planName } from './summary'
import type { CtaState } from './useWizardNavigation'

/** Lepljiva traka sa akcijom — vidljiva samo na uskim ekranima. */
export function StickyFooterCta({
  cta,
  showPrice,
  onNext,
  onBack,
}: {
  cta: CtaState
  showPrice: boolean
  onNext: () => void
  onBack: () => void
}) {
  const { state, offer } = useOffer()

  return (
    <Stack
      spacing={1}
      sx={{
        position: 'sticky',
        bottom: 0,
        zIndex: 20,
        px: 2.5,
        pt: 1.75,
        pb: 'calc(16px + env(safe-area-inset-bottom))',
        bgcolor: 'color-mix(in oklab, var(--mui-palette-background-default) 88%, transparent)',
        backdropFilter: 'saturate(180%) blur(20px)',
        borderTop: '1px solid',
        borderColor: 'line.soft',
        display: { xs: 'flex', md: 'none' },
      }}
    >
      {showPrice && (
        <Stack
          direction="row"
          sx={[
            { alignItems: 'baseline', gap: 1 },
            { px: 0.5, pb: 0.25 },
          ]}
        >
          <Typography variant="subtitle2" sx={{ color: 'ink.4', fontWeight: 400 }}>
            {planName(state.plan)}, {messages.summary.totalWithTax.toLowerCase()}
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Typography variant="amountMd">
            <AnimatedAmount value={offer.total} />
          </Typography>
          <Typography variant="subtitle2" sx={{ color: 'ink.4' }}>
            {messages.app.currency}
          </Typography>
        </Stack>
      )}

      <Stack direction="row" sx={{ gap: 1 }}>
        {cta.canGoBack && (
          <Button
            onClick={onBack}
            startIcon={<ChevronLeft size={16} strokeWidth={2.2} />}
            sx={{
              minHeight: 56,
              px: 2.5,
              flex: 'none',
              border: '1.5px solid',
              borderColor: 'tint.line',
              borderRadius: 2,
              bgcolor: 'tint.bg',
              color: 'primary.main',
              whiteSpace: 'nowrap',
            }}
          >
            {messages.nav.back}
          </Button>
        )}
        <Button
          variant="contained"
          size="large"
          onClick={onNext}
          loading={cta.loading}
          endIcon={cta.showArrow ? <ChevronRight size={16} strokeWidth={2.4} /> : null}
          sx={(theme) => ({
            flex: 1,
            borderRadius: 2,
            animation: state.rejectedAttempts
              ? `shake .32s ${theme.easing.shake} ${state.rejectedAttempts}`
              : 'none',
          })}
        >
          {cta.label}
        </Button>
      </Stack>

      {cta.note && (
        <Typography variant="caption" sx={{ textAlign: 'center', color: 'ink.5' }}>
          {cta.note}
        </Typography>
      )}
    </Stack>
  )
}
