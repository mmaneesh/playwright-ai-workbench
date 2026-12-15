import { test, expect } from '@examples/billpay/fixtures';
import { BillSingleResponseSchema } from '@examples/billpay/types/schemas/bill.schema';
import {
  PaymentMethodResponseSchema,
  PaymentResponseSchema,
} from '@examples/billpay/types/schemas/payment.schema';

// The old single chained test, split. Each test gets its own user, payment method and bill
// from a fixture (`isolatedUser`, `pendingBill`, `paidBill`), so none depends on another.

test(
  'a new bill for the isolated user starts pending and the payment method is active',
  { tag: '@api' },
  async ({ authedRequest, pendingBill }) => {
    await test.step('Fetch the bill that was created for this run', async () => {
      const response = await authedRequest.get(`/v1/bills/${pendingBill.billId}`);
      expect(response.status()).toBe(200);
      const parsed = BillSingleResponseSchema.parse(await response.json());
      expect(parsed.data.userId).toBe(pendingBill.userId);
      expect(parsed.data.status).toBe('pending');
    });

    await test.step("Verify the isolated user's payment method is active", async () => {
      // /v1/payment-methods?userId=... does not filter server-side (verified live), so the
      // payment method is fetched by id.
      const response = await authedRequest.get(
        `/v1/payment-methods/${pendingBill.paymentMethodId}`
      );
      expect(response.status()).toBe(200);
      const parsed = PaymentMethodResponseSchema.parse(await response.json());
      expect(parsed.data.userId).toBe(pendingBill.userId);
      expect(parsed.data.isActive).toBe(true);
    });
  }
);

test(
  'paying a bill gives a completed receipt and moves the bill to paid',
  { tag: '@api' },
  async ({ authedRequest, paidBill }) => {
    await test.step('Retrieve the payment receipt and verify it is completed', async () => {
      const response = await authedRequest.get(`/v1/payments/${paidBill.paymentId}`);
      expect(response.status()).toBe(200);
      const parsed = PaymentResponseSchema.parse(await response.json());
      expect(parsed.data.id).toBe(paidBill.paymentId);
      expect(parsed.data.billId).toBe(paidBill.billId);
      expect(parsed.data.status).toBe('completed');
    });

    await test.step('Verify that the bill status has transitioned to paid', async () => {
      // Payment processing is asynchronous: the bill briefly stays "pending" after the
      // payment call returns. Poll instead of asserting once (no hard sleep).
      await expect
        .poll(
          async () => {
            const response = await authedRequest.get(`/v1/bills/${paidBill.billId}`);
            expect(response.status()).toBe(200);
            return BillSingleResponseSchema.parse(await response.json()).data.status;
          },
          { message: 'Expected bill status to transition to paid', timeout: 10_000 }
        )
        .toBe('paid');
    });
  }
);
