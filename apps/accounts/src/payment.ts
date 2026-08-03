/**
 * Payment provider abstraction. Production swaps MockPaymentProvider
 * for a real processor behind this interface — no live card rails in v0.
 */

export interface PaymentResult {
  ok: true;
  providerRef: string;
  amountCents: number;
}

export interface PaymentProvider {
  readonly name: string;
  /**
   * Charge / capture a prepaid credit purchase.
   * Mock always succeeds for valid positive amounts.
   */
  charge(amountCents: number): Promise<PaymentResult>;
}

export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock";
  private seq = 0;

  async charge(amountCents: number): Promise<PaymentResult> {
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      throw new Error("MockPaymentProvider: amountCents must be a positive integer");
    }
    this.seq += 1;
    return {
      ok: true,
      providerRef: `mock_${Date.now()}_${this.seq}`,
      amountCents,
    };
  }
}
