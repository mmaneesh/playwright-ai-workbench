import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { APIRequestContext, TestInfo } from '@playwright/test';
import { payBill } from '../../helpers/payment.helper';

// The declined-payment rule (D-030) against a fake request: no network, no data created.

type Reply = { http?: number; status?: string; code?: string; billId?: string };

const declined: Reply = { status: 'failed', code: 'BANK_DECLINED' };
const paid: Reply = { status: 'completed' };
function expectPay(
  label: string,
  replies: Reply[],
  want: { posts: number; declines: number; error?: RegExp }
): void {
  void test(label, async (t) => {
    t.mock.method(console, 'log', () => {});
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
    try {
      await payBill(
        request as unknown as APIRequestContext,
        { billId: 'bill-1', amount: 1, paymentMethodId: 'pm-1' },
        { annotations } as unknown as TestInfo
      );
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    assert.match(message, want.error ?? /^$/);
    assert.deepEqual([posts, annotations.length], [want.posts, want.declines]);
  });
}

expectPay('a completed payment is paid once', [paid], { posts: 1, declines: 0 });
expectPay('one decline is paid again', [declined, paid], { posts: 2, declines: 1 });
expectPay('three declines fail, with no fourth attempt', [declined], {
  posts: 3,
  declines: 3,
  error: /payment failed after 3 attempts/,
});
expectPay(
  'another failure code fails at once',
  [{ status: 'failed', code: 'INVALID_PAYMENT_METHOD' }, paid],
  { posts: 1, declines: 0, error: /INVALID_PAYMENT_METHOD/ }
);
expectPay('an error status fails at once', [{ ...declined, http: 500 }, paid], {
  posts: 1,
  declines: 0,
  error: /HTTP 500/,
});
expectPay('a wrong billId fails at once', [{ ...declined, billId: 'bill-2' }, paid], {
  posts: 1,
  declines: 0,
  error: /bill-2/,
});
