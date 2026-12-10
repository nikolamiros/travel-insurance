import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { formatAmount, money } from '@/domain/money'
import { AnimatedAmount } from './AnimatedAmount'

const target = money(2843)
const finalText = formatAmount(target)

describe('iznos koji se odbrojava', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('čitač ekrana odmah dobija konačan iznos, ne međuvrednosti', () => {
    render(<AnimatedAmount value={target} />)

    const readable = screen
      .getAllByText(finalText)
      .filter((element) => !element.closest('[aria-hidden="true"]'))
    expect(readable).toHaveLength(1)
  })

  it('vidljivi broj stiže do konačnog iznosa', async () => {
    const { container } = render(<AnimatedAmount value={target} />)
    const visible = container.querySelector('[aria-hidden="true"]')

    await waitFor(() => expect(visible).toHaveTextContent(finalText), { timeout: 2000 })
  })

  it('bez klizanja kad je u sistemu isključeno kretanje', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    )
    const { container } = render(<AnimatedAmount value={target} />)

    // Već pri prvom iscrtavanju, bez čekanja na animaciju.
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(finalText)
  })
})
