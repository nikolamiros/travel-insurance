import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '@mui/material/styles'
import { describe, expect, it } from 'vitest'

import { messages } from '@/shared/i18n/messages'
import { theme } from '@/shared/theme/theme'
import { PhoneField } from './PhoneField'

const label = new RegExp(messages.details.phone)

/** Kontrolisano polje kao u obrascu — u stanju stoje same cifre. */
function Harness() {
  const [phone, setPhone] = useState('')
  return (
    <ThemeProvider theme={theme}>
      <PhoneField id="phone" value={phone} onChange={setPhone} />
      <output data-testid="stored">{phone}</output>
    </ThemeProvider>
  )
}

const setup = () => {
  const user = userEvent.setup()
  render(<Harness />)
  return { user, input: screen.getByRole('textbox', { name: label }) as HTMLInputElement }
}

describe('polje za telefon', () => {
  it('razdvaja cifre u grupe dok se kuca, a čuva čist broj', async () => {
    const { user, input } = setup()
    await user.type(input, '655553333')

    expect(input).toHaveValue('65 555 3333')
    // Razmaci su prikaz — dalje u aplikaciju ide samo ono što je uneto.
    expect(screen.getByTestId('stored')).toHaveTextContent('655553333')
  })

  it('svodi nalepljen broj sa pozivnim brojem na nacionalni', async () => {
    const { user, input } = setup()
    await user.click(input)
    await user.paste('+381 64 123 4567')

    expect(input).toHaveValue('64 123 4567')
  })

  it('briše cifru kada „backspace" padne na razmak', async () => {
    const { user, input } = setup()
    await user.type(input, '655')
    expect(input).toHaveValue('65 5')

    // Kursor se vraća tačno iza razmaka. „Backspace" bi tu obrisao razmak, koji
    // bi formatiranje odmah vratilo — pa se ne bi desilo ništa. Umesto toga se
    // briše cifra ispred njega.
    await user.type(input, '{ArrowLeft}{Backspace}')
    expect(input).toHaveValue('65')
    expect(screen.getByTestId('stored')).toHaveTextContent('65')
  })

  it('pozivni broj se pojavljuje tek uz fokus, kao i podignuta oznaka', async () => {
    const { user, input } = setup()
    expect(screen.queryByText(messages.details.phoneDialCode)).not.toBeInTheDocument()

    await user.click(input)
    expect(screen.getByText(messages.details.phoneDialCode)).toBeInTheDocument()
  })
})
