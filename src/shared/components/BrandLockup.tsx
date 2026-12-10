import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import logoHorizontal from '@/assets/brand/generali-horizontal.jpg'
import { messages } from '@/shared/i18n/messages'

interface BrandLockupProps {
  /** Visina logotipa u pikselima; širina sledi odnos stranica znaka. */
  logoHeight: number
  /** Naziv proizvoda uz znak — na telefonu se sklanja kad zaglavlje nosi cenu. */
  showTitle?: boolean
}

/**
 * Znak osiguravača i naziv proizvoda, razdvojeni tankom linijom.
 *
 * Naziv je `h1` strane iako je vizuelno tih: glavni naslov ekrana je pitanje
 * koraka (`h2`), a čitač ekrana i dalje dobija jedan `h1` koji kaže gde je.
 */
export function BrandLockup({ logoHeight, showTitle = true }: BrandLockupProps) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, minWidth: 0 }}>
      <Box
        component="img"
        src={logoHorizontal}
        alt={messages.app.brandName}
        sx={{
          height: logoHeight,
          width: 'auto',
          display: 'block',
          flex: 'none',
          /*
            Izvorni logotip je JPG na beloj podlozi. `multiply` belu pretapa u
            boju ispod, pa znak stoji na sivoj podlozi bez belog pravougaonika —
            a sam fajl ostaje netaknut, onakav kakav je stigao od brenda.
          */
          mixBlendMode: 'multiply',
        }}
      />
      {showTitle && (
        <>
          <Box
            aria-hidden
            sx={{ width: '1px', alignSelf: 'stretch', my: 0.25, bgcolor: 'line.strong' }}
          />
          <Typography
            variant="subtitle1"
            component="h1"
            sx={{ color: 'ink.2', whiteSpace: 'nowrap' }}
          >
            {messages.app.title}
          </Typography>
        </>
      )}
    </Stack>
  )
}
