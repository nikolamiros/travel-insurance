import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { messages } from '@/shared/i18n/messages'
import { useOffer } from '../state/OfferProvider'
import { useFocusOnReject } from '../useFocusOnReject'
import { missingBasics } from '../useWizardNavigation'
import { DatesStep } from './DatesStep'
import { ZoneStep } from './ZoneStep'
import { TravelersStep } from './TravelersStep'
import { PurposeField } from './PurposeField'

/**
 * Prvi korak — „Osnovni podaci", isti obim kao na pravom sajtu.
 *
 * Tri pitanja (kada / gde / ko) dele jedan ekran, ali su razdvojena naslovima
 * sekcija. Svaka sekcija ostaje zaseban fajl, pa se može premestiti u sopstveni
 * korak bez prepisivanja — dovoljno je dopuniti `STEPS`.
 */
export function BasicsStep() {
  const { state } = useOffer()

  /*
    Redosled polja zna samo ovaj ekran, jer samo on zna raspored sekcija — zato
    se **prvo** neizabrano bira ovde, a odvođenje radi zajednički hook. Sama
    polja prikazuju svoju poruku nezavisno.
  */
  const [firstMissing] = missingBasics(state)
  useFocusOnReject(firstMissing ? `#field-${firstMissing}` : null)

  return (
    <Stack spacing={5}>
      <Section title={messages.dates.title}>
        <DatesStep />
      </Section>

      <Section title={messages.zone.title}>
        <ZoneStep />
      </Section>

      <Section title={messages.travelers.title}>
        <TravelersStep />
        <PurposeField />
      </Section>
    </Stack>
  )
}

interface SectionProps {
  title: string
  children: React.ReactNode
}

function Section({ title, children }: SectionProps) {
  return (
    <Stack spacing={2}>
      <Typography variant="h3">{title}</Typography>
      {children}
    </Stack>
  )
}
