import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'

import { LOCALE } from './domain/dates'
import { OfferProvider } from './features/offer/state/OfferProvider'
import { OfferWizard } from './features/offer/OfferWizard'
import { EmbedProvider } from './shared/embed/EmbedProvider'
import { theme } from './shared/theme/theme'

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={LOCALE}>
        {/* Veza sa domaćinom stoji iznad svega — i raspored zavisi od nje. */}
        <EmbedProvider>
          <OfferProvider>
            <OfferWizard />
          </OfferProvider>
        </EmbedProvider>
      </LocalizationProvider>
    </ThemeProvider>
  )
}
