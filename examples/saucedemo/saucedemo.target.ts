import type { Target } from '../../types/schemas/target.schema';

export default {
  name: 'saucedemo',
  aliases: ['saucedemo', 'sauce demo', 'swag labs'],
  summary: 'Public demo storefront built as an automation practice target',
  ui: {
    baseUrl: 'https://www.saucedemo.com',
    testIdAttribute: 'data-test',
    keyPages: [
      { path: '/', requiresLogin: false },
      {
        path: '/inventory.html',
        requiresLogin: true,
        expectStatus: { status: 404, reason: 'static host: the page is rendered by the client' },
      },
      {
        path: '/cart.html',
        requiresLogin: true,
        expectStatus: { status: 404, reason: 'static host: the page is rendered by the client' },
      },
      {
        path: '/checkout-step-one.html',
        requiresLogin: true,
        expectStatus: { status: 404, reason: 'static host: the page is rendered by the client' },
      },
      {
        path: '/checkout-step-two.html',
        requiresLogin: true,
        expectStatus: { status: 404, reason: 'static host: the page is rendered by the client' },
      },
    ],
  },
  database: { access: false },
  auth: {
    method: 'form',
    loginPath: '/',
    usernameEnv: 'SAUCEDEMO_USERNAME',
    passwordEnv: 'SAUCEDEMO_PASSWORD',
  },
  constraints: ['Shared public app: no changes beyond what "Reset App State" undoes'],
  scope: {
    included: ['Login', 'Inventory', 'Cart', 'Checkout', 'Seeded-defect accounts'],
    excluded: ['API (none exists)', 'Database (no access)'],
  },
  originConfirmedOn: '2026-12-04',
  unknowns: [],
} satisfies Target;
