import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '@mui/material/styles'
import { describe, expect, it, vi } from 'vitest'

import { money } from '@/domain/money'
import { messages } from '@/shared/i18n/messages'
import { theme } from '@/shared/theme/theme'
import { CardForm } from './CardForm'

const t = messages.sheet.card
const v = messages.validation

const setup = () => {
  const onSubmit = vi.fn()
  render(
    <ThemeProvider theme={theme}>
      <CardForm amount={money(3980)} onSubmit={onSubmit} />
    </ThemeProvider>,
  )
  return { user: userEvent.setup(), onSubmit }
}

const pay = async (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: /Platite/ }))

describe('forma za karticu', () => {
  it('ne prijavljuje greške pre prvog pokušaja', () => {
    setup()
    expect(screen.queryByText(v.cardNumberIncomplete)).not.toBeInTheDocument()
    expect(screen.queryByText(v.cardHolder)).not.toBeInTheDocument()
  })

  it('odbija praznu formu i vezuje poruke za polja', async () => {
    const { user, onSubmit } = setup()
    await pay(user)

    expect(onSubmit).not.toHaveBeenCalled()
    // Poruka mora biti dostupna preko `aria-describedby`, ne samo vizuelno.
    expect(screen.getByLabelText(t.number)).toHaveAccessibleDescription(v.cardNumberIncomplete)
    expect(screen.getByLabelText(t.holder)).toHaveAccessibleDescription(v.cardHolder)
  })

  it('hvata broj kartice koji ne prolazi Luhn proveru', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText(t.number), '4111111111111112')
    await pay(user)

    expect(screen.getByLabelText(t.number)).toHaveAccessibleDescription(v.cardNumberInvalid)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('traži četiri cifre CVV-a za Amex, tri za ostale', async () => {
    const { user } = setup()
    await user.type(screen.getByLabelText(t.number), '340000000000009')
    await user.type(screen.getByLabelText(t.cvv), '123')
    await pay(user)

    // Dužina CVV-a zavisi od izdavaoca — zato je provera nad celim objektom.
    expect(screen.getByLabelText(t.cvv)).toHaveAccessibleDescription(v.cardCvv(4))
  })

  it('predaje podatke kada je sve ispravno', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText(t.number), '4111111111111111')
    await user.type(screen.getByLabelText(t.expiry), '1230')
    await user.type(screen.getByLabelText(t.cvv), '123')
    await user.type(screen.getByLabelText(t.holder), 'MARKO PETROVIC')
    await pay(user)

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      // Broj se formatira dok se kuca, a predaje se tako kako se vidi.
      number: '4111 1111 1111 1111',
      expiry: '12/30',
      cvv: '123',
      holderName: 'MARKO PETROVIC',
    })
  })
})
