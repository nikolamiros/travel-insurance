import { useCallback, useMemo, useRef, useState } from 'react'
import type { CardDetails } from '@/domain/schemas/card'
import type { Money } from '@/domain/money'
import {
  MockPaymentProvider,
  buildReference,
  type PaymentProvider,
  type PaymentStage,
  type TransferSlip,
} from './PaymentProvider'

export type SheetKind = 'card' | 'redirect' | 'slip' | null

interface StartArgs {
  method: 'card' | 'slip'
  amount: Money
  payerName: string
  payerEmail: string
  description: string
}

/**
 * Vodi tok naplate, ali ne zna kako se plaća — to je posao `PaymentProvider`-a.
 * Zamena mock implementacije pravim procesorom ne dira nijednu komponentu.
 */
export function usePaymentFlow(provider: PaymentProvider = defaultProvider) {
  const [sheet, setSheet] = useState<SheetKind>(null)
  const [stage, setStage] = useState<PaymentStage>('validating')
  const [slip, setSlip] = useState<TransferSlip | null>(null)
  const [policyNumber, setPolicyNumber] = useState<string | null>(null)
  const request = useRef<StartArgs | null>(null)

  const start = useCallback(
    async (args: StartArgs) => {
      request.current = args
      if (args.method === 'card') {
        setSheet('card')
        return
      }
      const created = await provider.createTransferSlip({
        amount: args.amount,
        reference: buildReference(args.payerEmail || args.payerName),
        description: args.description,
        payerName: args.payerName,
      })
      setSlip(created)
      setSheet('slip')
    },
    [provider],
  )

  const payWithCard = useCallback(
    async (card: CardDetails) => {
      const args = request.current
      if (!args) return

      setSheet('redirect')
      setStage('validating')
      const outcome = await provider.payByCard(
        {
          amount: args.amount,
          reference: buildReference(args.payerEmail || args.payerName),
          description: args.description,
          payerName: args.payerName,
        },
        card,
        setStage,
      )

      if (outcome.status === 'succeeded') {
        setPolicyNumber(outcome.policyNumber)
        setSheet(null)
      }
      return outcome
    },
    [provider],
  )

  const close = useCallback(() => {
    // Potvrda kod banke je već pokrenuta — zatvaranje bi ostavilo tok u pola.
    setSheet((current) => (current === 'redirect' ? current : null))
  }, [])

  const reset = useCallback(() => {
    setSheet(null)
    setSlip(null)
    setPolicyNumber(null)
    request.current = null
  }, [])

  return useMemo(
    () => ({ sheet, stage, slip, policyNumber, start, payWithCard, close, reset, setPolicyNumber }),
    [sheet, stage, slip, policyNumber, start, payWithCard, close, reset],
  )
}

const defaultProvider = new MockPaymentProvider()
