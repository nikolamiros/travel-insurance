import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Check } from 'lucide-react'

import { formatAmount } from '@/domain/money'
import { messages } from '@/shared/i18n/messages'
import { StepRail } from '@/shared/components/StepRail'
import { BrandLockup } from '@/shared/components/BrandLockup'
import { phaseProgress, progressIndex } from './state/steps'
import { useOffer } from './state/OfferProvider'

const phaseNames = messages.phases.map((p) => p.name)
const phaseShortNames = messages.phases.map((p) => p.short)

/** Kompaktno zaglavlje sa lepljivom trakom napretka — samo na uskim ekranima. */
export function MobileHeader({ showPrice }: { showPrice: boolean }) {
  const { state, offer } = useOffer()

  return (
    <Stack
      spacing={1.375}
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        px: 2.5,
        pt: 1.625,
        pb: 1.375,
        bgcolor: 'color-mix(in oklab, var(--mui-palette-background-default) 86%, transparent)',
        backdropFilter: 'saturate(180%) blur(20px)',
        display: { xs: 'flex', md: 'none' },
      }}
    >
      <Stack direction="row" sx={[{ alignItems: 'center', gap: 1.5 }, { minHeight: 30 }]}>
        {/*
          Bez imena faze ispod naslova: traka odmah ispod već označava tekući
          korak, pa je red bio drugi zapis iste stvari — a od tri sitna reda u
          lepljivom zaglavlju se ni naslov nije čitao. Zaglavlje je time i niže,
          što na telefonu vredi više od ponovljenog podatka.
        */}
        {/* Kad zaglavlje nosi cenu, na 360px ne staju i znak, i naziv, i iznos. */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <BrandLockup logoHeight={18} showTitle={!showPrice} />
        </Box>
        {showPrice && (
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="amountSm" sx={{ color: 'primary.main' }}>
              {formatAmount(offer.total)}
            </Typography>
            <Typography variant="caption" sx={{ fontSize: 11, color: 'ink.4' }}>
              {messages.app.totalSuffix}
            </Typography>
          </Box>
        )}
      </Stack>
      <StepRail
        values={phaseProgress(state.stepIndex)}
        phaseNames={phaseNames}
        labels={phaseShortNames}
        currentIndex={progressIndex(state.stepIndex)}
        statusText={messages.phaseStatus}
      />
    </Stack>
  )
}

/** Široko zaglavlje sa imenovanim fazama. */
export function DesktopHeader() {
  const { state } = useOffer()
  const currentPhase = progressIndex(state.stepIndex)

  return (
    <Stack
      spacing={2.5}
      sx={{
        width: '100%',
        maxWidth: 1120,
        mx: 'auto',
        px: 4,
        pt: 4,
        display: { xs: 'none', md: 'flex' },
      }}
    >
      {/*
        Znak osiguravača umesto ikonice aviona — avion je bio ilustracija iz
        biblioteke, ne brend. Naziv proizvoda stoji tiho uz znak: glavni naslov
        ekrana je pitanje („Kada putujete?"), ne ime aplikacije.
      */}
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1.375 }}>
        <BrandLockup logoHeight={24} />
        <Box sx={{ flex: 1 }} />
        <Link
          href={`tel:${messages.app.assistancePhone.replace(/\s/g, '')}`}
          sx={{
            fontSize: 13,
            color: 'ink.4',
            fontWeight: 400,
            '&:hover': { color: 'primary.main' },
          }}
        >
          {messages.app.assistanceLabel} · {messages.app.assistancePhone}
        </Link>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1.25 }}>
        {messages.phases.map((phase, i) => {
          const done = currentPhase > i
          const active = currentPhase === i
          return (
            <Stack key={phase.name} spacing={1.25}>
              <Box
                sx={{
                  height: 3,
                  borderRadius: '999px',
                  bgcolor: 'line.strong',
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={(theme) => ({
                    height: '100%',
                    width: done ? '100%' : active ? '50%' : '0%',
                    borderRadius: '999px',
                    bgcolor: 'primary.main',
                    transition: `width .5s ${theme.easing.standard}`,
                  })}
                />
              </Box>
              <Stack direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
                <Box
                  aria-hidden
                  sx={{
                    width: 22,
                    height: 22,
                    borderRadius: '999px',
                    flex: 'none',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    bgcolor: done || active ? 'primary.main' : 'line.strong',
                    color: done || active ? 'primary.contrastText' : 'ink.4',
                    // Prsten razdvaja tekući korak od završenih, koji dele boju.
                    boxShadow: active ? '0 0 0 3px var(--mui-palette-tint-bg)' : 'none',
                  }}
                >
                  {/* Kvačica umesto broja — završeno se razlikuje i oblikom, ne samo bojom. */}
                  {done ? <Check size={13} strokeWidth={3} /> : i + 1}
                </Box>
                <Typography
                  variant="body2"
                  sx={{
                    minWidth: 0,
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    color: active ? 'text.primary' : done ? 'text.secondary' : 'ink.5',
                  }}
                >
                  {phase.name}
                </Typography>
              </Stack>
            </Stack>
          )
        })}
      </Box>
    </Stack>
  )
}
