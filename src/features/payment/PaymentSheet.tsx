import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { X } from 'lucide-react'

/**
 * Isti sadržaj u dva oblika: donji list na telefonu, dijalog na desktopu.
 *
 * Za razliku od ručno napisanog modala u prototipu, oba oblika donose
 * zaključavanje fokusa, zatvaranje tasterom Escape i blokiranje skrola
 * pozadine — bez ijedne linije koda sa naše strane.
 */

interface PaymentSheetProps {
  open: boolean
  title: string
  /** Tok potvrde kod banke se ne sme prekinuti. */
  dismissible?: boolean
  onClose: () => void
  children: ReactNode
}

export function PaymentSheet({
  open,
  title,
  dismissible = true,
  onClose,
  children,
}: PaymentSheetProps) {
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up('md'))
  const handleClose = () => {
    if (dismissible) onClose()
  }

  const header = (
    <Stack
      spacing={1.5}
      sx={{ position: 'sticky', top: 0, zIndex: 2, bgcolor: 'background.default', pb: 1.5 }}
    >
      {!isDesktop && (
        <Box
          aria-hidden
          sx={{
            width: 38,
            height: 4,
            borderRadius: '999px',
            bgcolor: 'line.strong',
            alignSelf: 'center',
            mt: 0.75,
          }}
        />
      )}
      <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1.5 }}>
        <Typography variant="h3" id="payment-sheet-title" sx={{ flex: 1 }}>
          {title}
        </Typography>
        {dismissible && (
          <IconButton
            onClick={onClose}
            aria-label="Zatvori"
            sx={{
              width: 32,
              height: 32,
              flex: 'none',
              bgcolor: 'muted.soft',
              color: 'ink.3',
              '&:hover': { bgcolor: 'muted.strong', color: 'text.primary' },
            }}
          >
            <X size={15} strokeWidth={2.2} />
          </IconButton>
        )}
      </Stack>
    </Stack>
  )

  const body = (
    <Box
      sx={{
        px: { xs: 2.5, md: 3.25 },
        pt: { xs: 1.25, md: 1.75 },
        pb: { xs: 'calc(24px + env(safe-area-inset-bottom))', md: 3.25 },
      }}
    >
      {header}
      {children}
    </Box>
  )

  if (isDesktop) {
    return (
      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby="payment-sheet-title"
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: { maxHeight: '88dvh' } } }}
      >
        {body}
      </Dialog>
    )
  }

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={handleClose}
      aria-labelledby="payment-sheet-title"
      slotProps={{ paper: { sx: { maxHeight: '92dvh' } } }}
    >
      {body}
    </Drawer>
  )
}
