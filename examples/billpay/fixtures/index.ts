import '@helpers/env.helper';
import { test as base, type APIRequestContext } from '@playwright/test';
import { apiKeyOf, baseUrlFor, targetFor } from '@helpers/target.helper';
import { UserResponseSchema } from '../types/schemas/user.schema';
import {
  PaymentMethodResponseSchema,
  PaymentResponseSchema,
} from '../types/schemas/payment.schema';
import { BillerListResponseSchema } from '../types/schemas/biller.schema';
import { BillSingleResponseSchema } from '../types/schemas/bill.schema';
import { payBill } from '../helpers/payment.helper';

type IsolatedUser = {
  userId: string;
  paymentMethodId: string;
};

type PendingBill = IsolatedUser & { billId: string; amount: number };
type PaidBill = PendingBill & { paymentId: string };

type ApiFixtures = {
  authedRequest: APIRequestContext;
  isolatedUser: IsolatedUser;
  pendingBill: PendingBill;
  paidBill: PaidBill;
};

export const test = base.extend<ApiFixtures>({
  authedRequest: async ({ playwright }, use) => {
    const key = apiKeyOf(await targetFor('api'), process.env);
    const context = await playwright.request.newContext({
      baseURL: await baseUrlFor('api'),
      extraHTTPHeaders: {
        [key.header]: key.value,
        Accept: 'application/json',
      },
    });

    await use(context);
    await context.dispose();
  },

  // A dedicated user + payment method created per test run, never shared with
  // other runs or other tests. Verified live: DELETE on /v1/bills is 405
  // (unsupported), and DELETE on /v1/users or /v1/payment-methods is blocked
  // by referential integrity (409) while a bill exists against them - so
  // nothing created here can ever be torn down. Isolation instead comes from
  // never touching shared records (e.g. user-demo-001) in the first place.
  isolatedUser: async ({ authedRequest }, use, testInfo) => {
    const runId = `${testInfo.testId}-${Date.now()}`;

    const userResponse = await authedRequest.post('/v1/users', {
      data: {
        firstName: 'Workbench',
        lastName: 'Isolation',
        email: `${runId}@workbench.test`,
      },
    });
    const user = UserResponseSchema.parse(await userResponse.json());

    const paymentMethodResponse = await authedRequest.post('/v1/payment-methods', {
      data: {
        userId: user.data.id,
        type: 'upi',
        displayName: 'Workbench Isolation UPI',
        upiId: `${runId}@okaxis`,
        isDefault: true,
      },
    });
    const paymentMethod = PaymentMethodResponseSchema.parse(await paymentMethodResponse.json());

    await use({ userId: user.data.id, paymentMethodId: paymentMethod.data.id });
  },

  // A new pending bill for the isolated user, on the first biller the service lists.
  pendingBill: async ({ authedRequest, isolatedUser }, use) => {
    const amount = 499;
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const billers = await authedRequest.get('/v1/billers', { params: { limit: 1 } });
    const billerId = BillerListResponseSchema.parse(await billers.json()).data[0].id;
    const created = await authedRequest.post('/v1/bills', {
      data: {
        userId: isolatedUser.userId,
        billerId,
        customerIdentifier: '9876543210',
        customerName: 'Workbench Automation User',
        amount,
        dueDate,
      },
    });
    const bill = BillSingleResponseSchema.parse(await created.json());
    await use({ ...isolatedUser, billId: bill.data.id, amount });
  },

  // The pending bill after one payment call (a declined payment is paid once more,
  // annotated on the test: payBill, D-030).
  paidBill: async ({ authedRequest, pendingBill }, use, testInfo) => {
    const { parsed } = await payBill(
      authedRequest,
      {
        billId: pendingBill.billId,
        amount: pendingBill.amount,
        paymentMethodId: pendingBill.paymentMethodId,
      },
      testInfo
    );
    await use({ ...pendingBill, paymentId: PaymentResponseSchema.parse(parsed).data.id });
  },
});

export { expect } from '@playwright/test';
