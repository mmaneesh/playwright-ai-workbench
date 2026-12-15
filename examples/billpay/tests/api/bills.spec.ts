import { test, expect } from '@examples/billpay/fixtures';
import {
  BillListResponseSchema,
  BillSingleResponseSchema,
} from '@examples/billpay/types/schemas/bill.schema';
import { ErrorResponseSchema } from '@examples/billpay/types/schemas/error.schema';

const VALID_BILL = {
  userId: 'user-demo-001',
  billerId: 'biller-001',
  customerIdentifier: '9876543210',
  customerName: 'Workbench Automation User',
  amount: 499,
  dueDate: '2030-01-01',
};

test(
  'GET /v1/bills retrieves user bills matching query filter',
  { tag: '@api' },
  async ({ authedRequest }) => {
    let body: unknown;

    await test.step('Query bills for demo user', async () => {
      const response = await authedRequest.get('/v1/bills', {
        params: {
          userId: 'user-demo-001',
          limit: 10,
        },
      });
      expect(response.status()).toBe(200);
      body = await response.json();
    });

    await test.step('Validate bills list schema contract', async () => {
      const parsed = BillListResponseSchema.parse(body);
      expect(parsed.success).toBe(true);
      expect(Array.isArray(parsed.data)).toBe(true);
    });
  }
);

test(
  'GET /v1/bills/:id retrieves single bill contract',
  { tag: '@api' },
  async ({ authedRequest }) => {
    let body: unknown;

    await test.step('Fetch single existing bill', async () => {
      const response = await authedRequest.get('/v1/bills/bill-001');
      expect(response.status()).toBe(200);
      body = await response.json();
    });

    await test.step('Validate single bill schema contract', async () => {
      const parsed = BillSingleResponseSchema.parse(body);
      expect(parsed.success).toBe(true);
      expect(parsed.data.id).toBe('bill-001');
      expect(parsed.data.userId).toBe('user-demo-001');
    });
  }
);

// Negative cases (answers observed live 2026-12-15). Each is refused, so nothing is created.
const refusedBills = [
  {
    title: 'a bill with no fields is refused with a validation error for each required field',
    data: {},
    status: 400,
    code: 'VALIDATION_ERROR',
    fields: ['userId', 'billerId', 'customerIdentifier', 'amount'],
  },
  {
    title: 'a bill with a negative amount is refused',
    data: { ...VALID_BILL, amount: -5 },
    status: 400,
    code: 'VALIDATION_ERROR',
    fields: ['amount'],
  },
  {
    title: 'a bill with a non-numeric amount is refused',
    data: { ...VALID_BILL, amount: 'abc' },
    status: 400,
    code: 'VALIDATION_ERROR',
    fields: ['amount'],
  },
  {
    title: 'a bill with a malformed due date is refused',
    data: { ...VALID_BILL, dueDate: 'not-a-date' },
    status: 400,
    code: 'VALIDATION_ERROR',
    fields: ['dueDate'],
  },
  {
    title: 'a bill for an unknown biller is refused with 404',
    data: { ...VALID_BILL, billerId: 'no-such-biller' },
    status: 404,
    code: 'NOT_FOUND',
    fields: [],
  },
];

for (const { title, data, status, code, fields } of refusedBills) {
  test(`POST /v1/bills: ${title}`, { tag: '@api' }, async ({ authedRequest }) => {
    await test.step('Send the invalid bill', async () => {
      const response = await authedRequest.post('/v1/bills', { data });
      expect(response.status()).toBe(status);
      const parsed = ErrorResponseSchema.parse(await response.json());
      expect(parsed.error.code).toBe(code);
      expect((parsed.error.details ?? []).map((detail) => detail.field).sort()).toEqual(
        [...fields].sort()
      );
    });
  });
}

test(
  'GET /v1/bills/:id for an unknown bill returns 404',
  { tag: '@api' },
  async ({ authedRequest }) => {
    await test.step('Request a bill that does not exist', async () => {
      const response = await authedRequest.get('/v1/bills/does-not-exist');
      expect(response.status()).toBe(404);
      const parsed = ErrorResponseSchema.parse(await response.json());
      expect(parsed.error.code).toBe('NOT_FOUND');
    });
  }
);
