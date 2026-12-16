import { checkContent } from './check-rules';

// A small, concrete eval pinned to known truth - protects
// check-rules.ts from being silently weakened (a pattern loosened, a rule
// dropped) without anyone noticing, since nothing else exercises its logic
// against deliberately bad and deliberately good code.

interface Case {
  name: string;
  code: string;
  file?: string; // defaults to a spec path
  expectRule: string | null; // the one rule that must fire, or null if none should
}

const cases: Case[] = [
  // Known-bad: each must be rejected by exactly the rule named.
  {
    name: 'waitForTimeout is rejected',
    code: `await page.waitForTimeout(2000);`,
    expectRule: 'NO_WAIT_FOR_TIMEOUT',
  },
  ...(
    [
      ['a promise sleep', 'new Promise((done) => setTimeout(done, 2000));', 'NO_SLEEP'],
      ['a window sleep', 'window.setTimeout(done, 2000);', 'NO_SLEEP'],
      ['a resolver-call sleep', 'setTimeout(() => done(), 2000);', 'NO_SLEEP'],
      ['the timers module', "import { setTimeout } from 'node:timers/promises';", 'NO_SLEEP'],
      ['a measurement window', 'setTimeout(() => {\n  stop();\n}, 2000);', null],
      ['test.setTimeout', 'test.setTimeout(30_000);', null],
      ['added retries', 'test.describe.configure({ retries: 3 });', 'NO_ADDED_RETRIES'],
      ['retries: 0', 'test.describe.configure({ retries: 0 });', null],
      ['test.fixme', "test.fixme('parked', run);", 'NO_FIXME'],
      ['describe.fixme', "test.describe.serial.fixme('parked', run);", 'NO_FIXME'],
    ] as const
  ).map(([name, code, expectRule]) => ({ name, code, expectRule })),
  ...[
    'expect(true).toBe(true);',
    "expect('ok').toEqual('ok');",
    'expect(total).toStrictEqual(total);',
    "expect.soft(1, 'count').toBe(1);",
    'expect(\n  response.status\n).toBe(\n  response.status,\n);',
    'expect(true).toBeTruthy();',
    'expect(0).toBeFalsy();',
    'expect(null).toBeNull();',
    'expect(undefined).toBeUndefined();',
    "expect('x').toBeDefined();",
  ].map((code) => ({ name: `vacuous: ${code}`, code, expectRule: 'NO_VACUOUS_ASSERTION' })),
  ...[
    'expect(total).toBe(3);',
    'expect(1).toBe(count);',
    'expect(true).toBe(false);',
    'expect(item.price).toBe(item.total);',
    'expect(total).toBe(totals);',
    'expect(readTotal()).toBe(readTotal());',
    'expect(isOpen).toBeTruthy();',
    'expect(found).toBeNull();',
    '// expect(true).toBe(true);',
  ].map((code) => ({ name: `can fail or is a comment: ${code}`, code, expectRule: null })),
  ...(
    [
      ['with no assertion', 'test.fail(true);\nawait page.reload();', false],
      ['with two assertions', 'test.fail(true);\nexpect(a).toBe(1);\nexpect(b).toBe(2);', false],
      ['with one', 'expect(a).toBe(1);\ntest.fail(true);\nexpect(b).toBe(2);', true],
      [
        'before the next test',
        "test.fail(true);\nexpect(a).toBe(1);\ntest('x', () => {\n  expect(b).toBe(2);\n});",
        true,
      ],
    ] as const
  ).map(([name, code, ok]) => ({
    name: `test.fail() ${name}`,
    code,
    expectRule: ok ? null : 'ONE_ASSERTION_AFTER_TEST_FAIL',
  })),
  {
    name: 'a spec that signs in from the environment with the trace on is rejected',
    code: `const creds = credentialsFromEnv(auth);\nawait signIn(page, auth, creds);`,
    expectRule: 'SECRET_SAFE_REQUIRED',
  },
  {
    name: 'a spec that opens key pages (may sign in) with the trace on is rejected',
    code: `await openKeyPage(page, target, keyPage);`,
    expectRule: 'SECRET_SAFE_REQUIRED',
  },
  {
    name: 'a spec that signs in from the environment with the trace off passes',
    code: `test.use({ trace: 'off' });\nconst creds = credentialsFromEnv(auth);`,
    expectRule: null,
  },
  {
    name: 'trace off only in a comment does not count',
    code: `// test.use({ trace: 'off' });\nconst creds = credentialsFromEnv(auth);`,
    expectRule: 'SECRET_SAFE_REQUIRED',
  },
  {
    name: 'a hand-written process.env read of a password with the trace on is rejected',
    code: `await page.getByLabel('Password').fill(process.env.APP_PASSWORD ?? '');`,
    expectRule: 'SECRET_SAFE_REQUIRED',
  },
  {
    name: 'a hand-written indexed process.env read with the trace on is rejected',
    code: `const value = process.env[auth.passwordEnv];`,
    expectRule: 'SECRET_SAFE_REQUIRED',
  },
  {
    name: 'a trace kept on failure does not count',
    code: `test.use({ trace: 'retain-on-failure' });\nconst creds = credentialsFromEnv(auth);`,
    expectRule: 'SECRET_SAFE_REQUIRED',
  },
  {
    name: 'a hand-written process.env read of a token with the trace off passes',
    code: `test.use({ trace: 'off' });\nconst token = process.env.API_TOKEN;`,
    expectRule: null,
  },
  {
    name: 'a process.env read of a non-secret setting is not judged',
    code: `const target = process.env.TARGET;`,
    expectRule: null,
  },
  {
    name: 'a process.env read of a password only in a comment is not judged',
    code: `// const password = process.env.APP_PASSWORD;`,
    expectRule: null,
  },
  {
    name: 'a setup file is not judged by the secret-safe rule',
    code: `const creds = credentialsFromEnv(auth);`,
    file: 'tests/ui/login.setup.ts',
    expectRule: null,
  },
  {
    name: 'XPath string locator is rejected',
    code: `await page.locator("//button[@id='submit']").click();`,
    expectRule: 'NO_XPATH',
  },
  {
    name: 'xpath= prefix locator is rejected',
    code: `await page.locator('xpath=//div').click();`,
    expectRule: 'NO_XPATH',
  },
  {
    name: 'any type annotation is rejected',
    code: `const value: any = response.data;`,
    expectRule: 'NO_ANY_TYPE',
  },
  {
    name: 'as any cast is rejected',
    code: `const value = response.data as any;`,
    expectRule: 'NO_ANY_TYPE',
  },
  {
    name: 'pseudo-Gherkin GIVEN is rejected',
    code: `await test.step('GIVEN the user is logged in', async () => {});`,
    expectRule: 'NO_PSEUDO_GHERKIN',
  },
  {
    name: 'pseudo-Gherkin WHEN is rejected',
    code: `await test.step('WHEN they click submit', async () => {});`,
    expectRule: 'NO_PSEUDO_GHERKIN',
  },
  // Known-good: none of these should trip any rule.
  {
    name: 'web-first assertion is allowed',
    code: `await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible();`,
    expectRule: null,
  },
  {
    name: 'getByRole locator is allowed',
    code: `await page.getByRole('textbox', { name: 'Email' }).fill('user@example.com');`,
    expectRule: null,
  },
  {
    name: 'explicit typed variable is allowed',
    code: `const value: string = response.data;`,
    expectRule: null,
  },
  {
    name: 'plain-language test.step is allowed',
    code: `await test.step('Log in as standard_user', async () => {});`,
    expectRule: null,
  },
  {
    name: 'raw #id locator is rejected',
    code: "page.locator('#login-button');",
    expectRule: 'NO_RAW_ID_LOCATOR',
  },
  {
    name: 'raw #id with an empty reason is rejected',
    code: "// locator-reason:\npage.locator('#login-button');",
    expectRule: 'NO_RAW_ID_LOCATOR',
  },
  {
    name: 'descendant CSS chain is rejected',
    code: "page.locator('div.item img');",
    expectRule: 'NO_CSS_CHAIN',
  },
  {
    name: 'child CSS chain is rejected',
    code: "page.locator('ul > li');",
    expectRule: 'NO_CSS_CHAIN',
  },
  {
    name: 'sibling CSS chain wrapped onto the next line is rejected',
    code: "page.locator(\n  'label + input'\n);",
    expectRule: 'NO_CSS_CHAIN',
  },
  {
    name: 'single class selector is rejected',
    code: "page.locator('.submit');",
    expectRule: 'NO_CLASS_SELECTOR',
  },
  {
    name: 'a reason does not exempt a class selector',
    code: "// locator-reason: no role\npage.locator('.submit');",
    expectRule: 'NO_CLASS_SELECTOR',
  },
  {
    name: 'assertion inside a page object is rejected',
    code: `await expect(this.title).toBeVisible();`,
    file: 'page-objects/pages/eval.page.ts',
    expectRule: 'NO_PAGE_OBJECT_ASSERTION',
  },
  {
    name: 'a getter accessor in a page object is rejected',
    code: `get title(): Locator {\n  return this.page.getByRole('heading');\n}`,
    file: 'page-objects/pages/eval.page.ts',
    expectRule: 'NO_PAGE_OBJECT_GETTER',
  },
  {
    name: 'a getter accessor in an example page object is rejected',
    code: `public get title() {\n  return this.page.getByRole('heading');\n}`,
    file: 'examples/eval/page-objects/pages/eval.page.ts',
    expectRule: 'NO_PAGE_OBJECT_GETTER',
  },
  {
    name: 'a readonly Locator field and an async method in a page object are allowed',
    code: `readonly title: Locator;\nasync open(): Promise<void> {\n  await this.page.goto('/');\n}`,
    file: 'page-objects/pages/eval.page.ts',
    expectRule: null,
  },
  {
    name: 'a getter outside page objects is allowed',
    code: `get total(): number {\n  return 1;\n}`,
    expectRule: null,
  },
  {
    name: 'assertion inside a spec is allowed',
    code: `await expect(title).toBeVisible();`,
    expectRule: null,
  },
  {
    name: 'raw #id with a reason is allowed',
    code: "// locator-reason: no role or label\npage.locator('#login-button');",
    expectRule: null,
  },
  {
    name: 'reason above a wrapped statement is allowed',
    code: "// locator-reason: no role\nthis.total = page\n  .locator('#total')\n  .describe('total');",
    expectRule: null,
  },
  {
    name: 'single attribute selector is allowed',
    code: 'page.locator(\'meta[name="description"]\');',
    expectRule: null,
  },
  { name: 'element selector is allowed', code: "page.locator('html');", expectRule: null },
  {
    name: 'attribute value with spaces and dots is allowed',
    code: 'page.locator(\'[aria-label="Total price v1.2 > 0"]\');',
    expectRule: null,
  },
  {
    name: 'templated data attribute is allowed',
    code: 'page.locator(`[data-x="add-${item.slug}"]`);',
    expectRule: null,
  },
  {
    name: 'class inside :has() is rejected',
    code: "page.locator('div:has(.a)');",
    expectRule: 'NO_CLASS_SELECTOR',
  },
  {
    name: 'class inside :not() is rejected',
    code: "page.locator('button:not(.x)');",
    expectRule: 'NO_CLASS_SELECTOR',
  },
  {
    name: 'id inside :is() is rejected',
    code: "page.locator(':is(#a)');",
    expectRule: 'NO_RAW_ID_LOCATOR',
  },
  {
    name: 'text with dots and brackets in :has-text() is allowed',
    code: 'page.locator(\'button:has-text("a (b.c) #1")\');',
    expectRule: null,
  },
];

function run(): void {
  console.log('Running guardrail-checker eval...');
  let failures = 0;

  for (const testCase of cases) {
    const violations = checkContent(testCase.file ?? 'eval.spec.ts', testCase.code);
    const firedRules = violations.map((v) => v.rule);
    const fired =
      testCase.expectRule === null
        ? firedRules.length === 0
        : firedRules.includes(testCase.expectRule);

    if (fired) {
      console.log(`  PASS: ${testCase.name}`);
    } else {
      failures++;
      console.error(`  FAIL: ${testCase.name}`);
      console.error(`     expected: ${testCase.expectRule ?? 'no violation'}`);
      console.error(`     got: ${firedRules.length > 0 ? firedRules.join(', ') : 'no violation'}`);
    }
  }

  if (failures > 0) {
    console.error(`\n${failures} of ${cases.length} guardrail eval case(s) failed.`);
    process.exit(1);
  }
  console.log(`\nAll ${cases.length} guardrail eval cases passed.`);
}

run();
