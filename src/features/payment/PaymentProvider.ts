import type { Money } from '@/domain/money'
import type { CardDetails } from '@/domain/schemas/card'

/**
 * Granica prema procesoru plaćanja.
 *
 * ────────────────────────────────────────────────────────────────────────
 *  UPOZORENJE PRE PRODUKCIJSKE INTEGRACIJE
 *
 *  `MockPaymentProvider` prima podatke o kartici zato što demonstrira tok
 *  bez pravog procesora. **Pravi procesor ih ne sme primiti ovim putem.**
 *  PCI-DSS traži da broj kartice i CVV nikada ne prođu kroz našu aplikaciju:
 *  koristi hosted fields procesora (iframe) ili preusmerenje na banku.
 *
 *  Kada se dodaje prava implementacija, `payByCard` treba da izgubi
 *  `CardDetails` argument i da umesto toga vrati token/URL koji je procesor
 *  izdao. Tip je namerno ovako postavljen da bi ta izmena bila vidljiva
 *  izmena ugovora, a ne nešto što neko slučajno provuče.
 * ────────────────────────────────────────────────────────────────────────
 */

export interface PaymentRequest {
  readonly amount: Money
  /** Poziv na broj — veže uplatu za polisu. */
  readonly reference: string
  readonly description: string
  readonly payerName: string
}

export type PaymentStage = 'validating' | 'contacting-bank' | 'authenticating' | 'done'

export interface PaymentOutcome {
  readonly status: 'succeeded' | 'failed'
  readonly policyNumber: string
  readonly failureReason?: string
}

export interface TransferSlip {
  readonly recipient: string
  readonly account: string
  readonly reference: string
  readonly paymentCode: string
  readonly amount: Money
}

export interface PaymentProvider {
  /** @see upozorenje iznad — `card` nestaje u produkcijskoj implementaciji. */
  payByCard(
    request: PaymentRequest,
    card: CardDetails,
    onStage?: (stage: PaymentStage) => void,
  ): Promise<PaymentOutcome>

  createTransferSlip(request: PaymentRequest): Promise<TransferSlip>
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Trajanje pojedinih faza 3-D Secure toka u demonstraciji. */
const STAGE_DELAYS: Record<Exclude<PaymentStage, 'done'>, number> = {
  validating: 700,
  'contacting-bank': 900,
  authenticating: 800,
}

export class MockPaymentProvider implements PaymentProvider {
  async payByCard(
    _request: PaymentRequest,
    _card: CardDetails,
    onStage?: (stage: PaymentStage) => void,
  ): Promise<PaymentOutcome> {
    for (const stage of ['validating', 'contacting-bank', 'authenticating'] as const) {
      onStage?.(stage)
      await delay(STAGE_DELAYS[stage])
    }
    onStage?.('done')
    return { status: 'succeeded', policyNumber: generatePolicyNumber() }
  }

  async createTransferSlip(request: PaymentRequest): Promise<TransferSlip> {
    await delay(200)
    return {
      recipient: 'Osiguravajuće društvo a.d.o.',
      account: '160-0000000123456-78',
      reference: request.reference,
      paymentCode: '221',
      amount: request.amount,
    }
  }
}

function generatePolicyNumber(): string {
  const year = new Date().getFullYear()
  const serial = String(Math.floor(Math.random() * 900000) + 100000)
  return `PO-${year}-${serial}`
}

/** Poziv na broj po modelu 97 — u produkciji ga dodeljuje zaledni sistem. */
export function buildReference(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i)
    hash |= 0
  }
  return `97-${(Math.abs(hash) % 9_000_000) + 1_000_000}`
}
