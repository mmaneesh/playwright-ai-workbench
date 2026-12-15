import type { APIRequestContext, APIResponse, TestInfo } from '@playwright/test';
import { PaymentResponseSchema, type PaymentResponse } from '../types/schemas/payment.schema';

const MAX_ATTEMPTS = 2; // the first try plus at most one retry
const DECLINED = 'BANK_DECLINED';

// The one exception to "never mask with a retry" (docs/INTENT.md §4 Stage 4, D-030,
// DEF-005): a payment the service declines with BANK_DECLINED is paid again, at most 2
// attempts. Every decline is annotated on the test as `payment-retry`, and a second decline
// fails the test. Anything else fails at once.
export async function payBill(
  request: APIRequestContext,
  data: { billId: string; amount: number; paymentMethodId: string },
  testInfo: TestInfo
): Promise<{ response: APIResponse; parsed: PaymentResponse }> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const response = await request.post('/v1/payments', { data });
    const status = response.status();
    if (status !== 200 && status !== 201) {
      const body = JSON.stringify(await response.json().catch(() => 'no JSON body'));
      throw new Error(`payment request failed: HTTP ${status} ${body}`);
    }
    const parsed = PaymentResponseSchema.parse(await response.json());
    if (!parsed.success) throw new Error('payment request failed: success is false');
    if (parsed.data.billId !== data.billId) {
      throw new Error(`payment is for ${parsed.data.billId}, not ${data.billId}`);
    }
    if (parsed.data.status !== 'failed') return { response, parsed };

    const { code = 'no code', reason = 'no reason' } = parsed.data.failure ?? {};
    if (code !== DECLINED) throw new Error(`payment failed: ${code} - ${reason}`);
    const note = `attempt ${attempt} declined: ${code} - ${reason} (${parsed.data.id})`;
    console.log(`payment declined, ${note}`);
    testInfo.annotations.push({ type: 'payment-retry', description: note });
  }
  throw new Error(`payment failed after ${MAX_ATTEMPTS} attempts (see payment-retry)`);
}
