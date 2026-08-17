import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { formatAmount } from '@/domain/money'
import { messages } from '@/shared/i18n/messages'
import { QrCode } from '@/shared/components/QrCode'
import type { TransferSlip } from './PaymentProvider'

const t = messages.sheet.slip

export function TransferSlipView({
  slip,
  payerName,
  planName,
  onFinish,
}: {
  slip: TransferSlip
  payerName: string
  planName: string
  onFinish: () => void
}) {
  const rows = [
    { key: 'payer', label: t.payer, value: payerName || t.payerFallback },
    { key: 'purpose', label: t.purpose, value: t.purposeValue(planName) },
    { key: 'recipient', label: t.recipient, value: slip.recipient },
    { key: 'account', label: t.account, value: slip.account },
    { key: 'reference', label: t.reference, value: slip.reference },
    { key: 'code', label: t.code, value: t.codeValue },
  ]

  return (
    <Stack spacing={1.75}>
      <Paper
        variant="outlined"
        sx={(theme) => ({
          borderRadius: `${theme.radius.card}px`,
          borderColor: 'line.strong',
          overflow: 'hidden',
          boxShadow: theme.layer.card,
        })}
      >
        <Stack
          direction="row"

          sx={[
            { alignItems: 'center', gap: 1.5 },
            { px: 2, py: 1.75, borderBottom: '1px solid', borderColor: 'line.soft' },
          ]}
        >
          <Typography
            variant="caption"
            sx={{
              flex: 1,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'ink.3',
            }}
          >
            {t.header}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: 'primary.main',
              bgcolor: 'tint.bg',
              borderRadius: '999px',
              px: 1.25,
              py: 0.625,
            }}
          >
            {t.badge}
          </Typography>
        </Stack>

        <Stack direction="row" sx={[{ gap: 2 }, { p: 2 }]}>
          <Stack spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
            {rows.map((row) => (
              <Box key={row.key} sx={{ minWidth: 0 }}>
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: 10,
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'ink.5',
                    display: 'block',
                  }}
                >
                  {row.label}
                </Typography>
                <Typography
                  variant="subtitle2"
                  sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {row.value}
                </Typography>
              </Box>
            ))}
          </Stack>

          <Stack spacing={1} sx={[{ alignItems: 'center' }, { width: 118, flex: 'none' }]}>
            <QrCode seed={0x4f2b} size={118} />
            <Typography
              variant="caption"
              sx={{ fontSize: 10, textAlign: 'center', color: 'ink.5' }}
            >
              {t.scanHint}
            </Typography>
          </Stack>
        </Stack>

        <Stack
          direction="row"

          sx={[
            { alignItems: 'baseline', gap: 1.25 },
            {
              px: 2,
              py: 1.75,
              borderTop: '1px dashed',
              borderColor: 'line.strong',
              bgcolor: 'surfaceSubtle',
            },
          ]}
        >
          <Typography variant="sectionLabel" sx={{ flex: 1, color: 'ink.4' }}>
            {t.amountLabel}
          </Typography>
          <Typography variant="amountMd">
            {formatAmount(slip.amount)}
          </Typography>
          <Typography variant="subtitle2" sx={{ color: 'ink.4' }}>
            {messages.app.currency}
          </Typography>
        </Stack>
      </Paper>

      <Typography variant="caption" sx={{ color: 'ink.4', px: 0.5 }}>
        {t.note}
      </Typography>

      <Stack spacing={1.125}>
        <Button variant="contained" size="large" onClick={onFinish}>
          {t.download}
        </Button>
        <Button
          variant="outlined"
          onClick={onFinish}
          sx={{ minHeight: 50, borderColor: 'line.strong', color: 'text.primary' }}
        >
          {t.email}
        </Button>
      </Stack>
    </Stack>
  )
}
