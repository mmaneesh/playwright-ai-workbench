import { defineTarget } from '../../types/schemas/target.schema';

export default defineTarget({
  name: 'todomvc',
  aliases: ['todomvc', 'todo mvc'],
  summary: 'Public TodoMVC demo app',
  ui: {
    baseUrl: 'https://demo.playwright.dev',
    keyPages: [{ path: '/todomvc/', requiresLogin: false }],
  },
  database: { access: false },
  auth: { method: 'none' },
  constraints: ['Public demo app'],
  scope: {
    included: ['UI: deterministic baseline'],
    excluded: ['API (UI only)', 'Database (UI only)'],
  },
  originConfirmedOn: '2026-12-04',
  knownDefects: [
    {
      check: 'accessibility',
      rule: 'color-contrast',
      selectors: [
        'h1',
        'p:nth-child(1)',
        'p:nth-child(2)',
        'p:nth-child(3)',
        'a[href$="remojansen/"]',
        'a[href$="todomvc.com"]',
      ],
      reason: 'DEF-004, see examples/todomvc/todomvc-defects.md',
      recordedOn: '2026-12-04',
    },
  ],
  unknowns: [
    'App not reached at Intake: the browser server blocked the origin (net::ERR_BLOCKED_BY_CLIENT); the origin allowlist that did it has since been removed',
    'Key page: Intake wrote /todomvc without reaching the app; the first baseline run showed a redirect to /todomvc/, and the path was corrected after Intake',
    'Database access not asked: recorded as false from the "UI only" statement',
    'Rate limits, data sharing or persistence, and environment type not stated',
    'Names the process layer must never use not stated: the aliases are derived from the target name',
    'Test id attribute not inspected',
  ],
});
