import type { APIRequestContext, TestInfo } from '@playwright/test';
import { payBill } from '../../helpers/payment.helper';

// The declined-payment rule (D-030) against a fake request: no network, no data created.

type Reply = { http?: number; status?: string; code?: string; billId?: string };

const declined: Reply = { status: 'failed', code: 'BANK_DECLINED' };
const paid: Reply = { status: 'completed' };
let failures = 0;

async function expectPay(
  label: string,
  replies: Reply[],
  want: { posts: number; declines: number; error?: RegExp }
): Promise<void> {
  let posts = 0;
  const request = {
    post: async () => {
      const reply = replies[Math.min(posts++, replies.length - 1)];
      const data = {
        id: 'pay-1',
        billId: reply.billId ?? 'bill-1',
        amount: 1,
        status: reply.status ?? 'completed',
        failure: reply.code ? { code: reply.code, reason: 'fixture' } : undefined,
      };
      return {
        status: () => reply.http ?? 201,
        json: async () => ({ success: true, data }),
      };
    },
  };
  const annotations: unknown[] = [];
  let message = '';
  const log = console.log;
  console.log = () => {};
  try {
    await payBill(
      request as unknown as APIRequestContext,
      { billId: 'bill-1', amount: 1, paymentMethodId: 'pm-1' },
      { annotations } as unknown as TestInfo
    );
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  } finally {
    console.log = log;
  }
  const errorOk = want.error ? want.error.test(message) : message === '';
  if (errorOk && posts === want.posts && annotations.length === want.declines) {
    return console.log(`  PASS: ${label}`);
  }
  failures++;
  console.error(
    `  FAIL: ${label} - posts=${posts} declines=${annotations.length} error="${message}"`
  );
}

console.log('Running payment-decline eval...');
await expectPay('a completed payment is paid once', [paid], { posts: 1, declines: 0 });
await expectPay('one decline is paid again', [declined, paid], { posts: 2, declines: 1 });
await expectPay('three declines fail, with no fourth attempt', [declined], {
  posts: 3,
  declines: 3,
  error: /payment failed after 3 attempts/,
});
await expectPay(
  'another failure code fails at once',
  [{ status: 'failed', code: 'INVALID_PAYMENT_METHOD' }, paid],
  { posts: 1, declines: 0, error: /INVALID_PAYMENT_METHOD/ }
);
await expectPay('an error status fails at once', [{ ...declined, http: 500 }, paid], {
  posts: 1,
  declines: 0,
  error: /HTTP 500/,
});
await expectPay('a wrong billId fails at once', [{ ...declined, billId: 'bill-2' }, paid], {
  posts: 1,
  declines: 0,
  error: /bill-2/,
});

if (failures > 0) {
  console.error(`\n${failures} payment eval case(s) failed.`);
  process.exit(1);
}
console.log('\nAll payment eval cases passed.');
