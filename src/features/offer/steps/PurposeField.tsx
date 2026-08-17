import Paper from '@mui/material/Paper'

import { TRIP_PURPOSES } from '@/domain/types'
import { messages } from '@/shared/i18n/messages'
import { Dropdown } from '@/shared/components/Dropdown'
import { useOffer, useOfferDispatch } from '../state/OfferProvider'

const t = messages.dates

/**
 * Svrha putovanja — poslednje pitanje prvog koraka.
 *
 * Stoji ispod sastava putnika, kao i na pravom sajtu: prvo se odgovori ko
 * putuje, pa tek onda zašto. Padajuća lista, ne pločice — šest naziva ide do 45
 * znakova („Poslovno-učešće u građevinskim radovima") i razbija mrežu.
 */
export function PurposeField() {
  const { state } = useOffer()
  const dispatch = useOfferDispatch()
  const error = state.showErrors && state.tripPurpose === null

  return (
    <Paper
      sx={(theme) => ({
        borderRadius: `${theme.radius.panel}px`,
        p: 2.25,
        boxShadow: theme.layer.card,
      })}
      id="field-purpose"
    >
      <Dropdown
        label={t.purposeLabel}
        value={state.tripPurpose ?? ''}
        error={error}
        {...(error ? { helperText: t.purposeRequired } : {})}
        options={TRIP_PURPOSES.map((purpose) => ({
          value: purpose,
          label: t.purposes[purpose],
        }))}
        onChange={(purpose) => dispatch({ type: 'setTripPurpose', purpose })}
      />
    </Paper>
  )
}
