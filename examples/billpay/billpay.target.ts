import type { Target } from '../../types/schemas/target.schema';

export default {
  name: 'billpay',
  aliases: ['billpay', 'gauravkhurana'],
  summary: 'Public bill-payment practice API (billers, bills, payments)',
  api: {
    baseUrl: 'https://billpay-api.gauravkhurana-practice-api.workers.dev',
    healthPath: '/health',
    contractTests: 'tests/api',
  },
  database: { access: false },
  auth: { method: 'apiKey', header: 'X-API-Key', keyEnv: 'API_KEY' },
  constraints: [
    'Shared public practice service: never change shared records (for example user-demo-001)',
    'Tests that write must create their own user and payment method for each run',
    'Created data cannot be torn down: DELETE on bills returns 405, and DELETE on users or payment methods returns 409 while a bill refers to them (as recorded in fixtures/api.fixture.ts)',
    'Synthetic data only',
    'Bill status changes asynchronously after a payment: poll, do not assert once',
  ],
  scope: {
    included: [
      'Health check',
      'Authentication and error responses (401, 404)',
      'Billers: categories, list with category filter and limit, single biller',
      'Bills: list by user, single bill, create',
      'Users: create (test data setup)',
      'Payment methods: create, single payment method',
      'Payments: pay a bill, single payment, bill status moves to paid',
      'File upload (multipart)',
      'Simulated latency and status codes (/v1/simulate)',
    ],
    excluded: [
      'UI (no UI surface declared)',
      'Database (no access)',
      'Load and stress testing',
      'Security penetration testing',
      'Deleting records, or changing records the run did not create',
    ],
  },
  originConfirmedOn: '2026-12-04',
  unknowns: [
    'Scope and constraints are a draft taken from the existing tests, fixtures and README; the owner has not confirmed them',
    'Database: recorded as no access because no connection or credential for one was found in what was read; the owner has not confirmed this',
    'Rate limits: none documented in what was read',
    'Environment type and data policy: whether data is reset, how long it is kept, and who else uses it',
    'Whether the owner of the service permits automated writes, and how much',
    'Auth: whether a Bearer token is also a supported method (the tests only send an invalid one), and which endpoints need no key',
    'API_KEY: the practice API publishes a demo key (in its docs); there is no fallback in the code, so set API_KEY in .env, the ENV file or CI, and where a real value should come from is not confirmed',
    'Whether an OpenAPI or other published contract exists',
    'The full list of endpoints and methods beyond those the existing tests call',
    'Whether the recorded DELETE behaviour (405 and 409) still holds; not re-checked at Intake',
  ],
} satisfies Target;
