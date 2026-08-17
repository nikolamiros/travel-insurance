import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Check } from 'lucide-react'

import { messages } from '@/shared/i18n/messages'
import type { PaymentStage } from './PaymentProvider'

const t = messages.sheet.redirect
const STAGES: readonly PaymentStage[] = ['validating', 'contacting-bank', 'authenticating']

export function RedirectProgress({ stage }: { stage: PaymentStage }) {
  const currentIndex = stage === 'done' ? STAGES.length : STAGES.indexOf(stage)

  return (
    <Stack
      spacing={2.75}
      sx={[{ alignItems: 'center' }, { textAlign: 'center', pt: 3.75, pb: 2.5, px: 1.25 }]}
    >
      <CircularProgress size={54} thickness={3.5} />

      <Stack spacing={0.875}>
        <Typography variant="h4">{t.heading}</Typography>
        <Typography variant="body1" sx={{ color: 'ink.3' }}>
          {t.body}
        </Typography>
      </Stack>

      {/* Napredak se objavljuje čitaču ekrana dok se koraci smenjuju. */}
      <Stack spacing={1.125} sx={{ width: '100%', pt: 0.5 }} aria-live="polite">
        {STAGES.map((item, i) => {
          const done = currentIndex > i
          const active = currentIndex === i
          return (
            <Stack
              key={item}
              direction="row"

              sx={[
                { alignItems: 'center', gap: 1.375 },
                {
                  px: 1.75,
                  py: 1.5,
                  borderRadius: 1.625,
                  bgcolor: active ? 'tint.bg' : 'transparent',
                  transition: 'background .3s ease',
                },
              ]}
            >
              <Box
                aria-hidden
                sx={{
                  width: 18,
                  height: 18,
                  borderRadius: '999px',
                  flex: 'none',
                  display: 'grid',
                  placeItems: 'center',
                  border: '1.5px solid',
                  borderColor: done || active ? 'primary.main' : 'line.strong',
                  bgcolor: done ? 'primary.main' : 'background.paper',
                  color: 'primary.contrastText',
                }}
              >
                {done && <Check size={10} strokeWidth={3.5} />}
              </Box>
              <Typography
                variant="subtitle2"
                sx={{
                  flex: 1,
                  textAlign: 'left',
                  color: done || active ? 'text.primary' : 'ink.5',
                }}
              >
                {t.steps[i]}
              </Typography>
            </Stack>
          )
        })}
      </Stack>
    </Stack>
  )
}
