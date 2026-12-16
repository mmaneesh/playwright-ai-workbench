import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestInfo } from '@playwright/test';
import { knownDefectNodes, reportKnownNodes, splitKnown } from '../../helpers/baseline.helper';
import {
  apiKeyOf,
  exampleNames,
  loadExampleTargets,
  loadTargets,
  parseTarget,
  pickTarget,
} from '../../helpers/target.helper';
import RedactReporter from '../../helpers/redact.reporter';
import { secretNames, secretSafe, traceFor } from '../../helpers/secret.helper';
import { sessionFile } from '../../helpers/session.helper';
import type { Target } from '../../types/schemas/target.schema';
import { hardcodedOrigins } from '../targets/origins';

// Schema and resolver cases for the target files (docs/INTENT.md §13). The fixtures
// are invented; the last cases validate every real target file (specs/ and examples/).

const web: Target = {
  name: 'web-one',
  aliases: ['web-one'],
  summary: 'fixture',
  ui: { baseUrl: 'https://one.example', keyPages: [{ path: '/', requiresLogin: false }] },
  database: { access: false },
  auth: { method: 'form', loginPath: '/', usernameEnv: 'APP_USER', passwordEnv: 'APP_PASSWORD' },
  constraints: [],
  scope: { included: ['login'], excluded: ['billing'] },
  unknowns: [],
};
const otherWeb: Target = { ...web, name: 'web-two' };
const service: Target = {
  ...web,
  name: 'service',
  ui: undefined,
  api: { baseUrl: 'https://api.example' },
  auth: { method: 'none' },
};

function expectThrow(label: string, run: () => unknown, message: RegExp): void {
  void test(label, () => assert.throws(run, message));
}

function expectName(label: string, run: () => Target, name: string): void {
  void test(label, () => assert.equal(run().name, name));
}

function reject(label: string, change: object, message: RegExp): void {
  expectThrow(label, () => parseTarget({ ...web, ...change }, 'fixture'), message);
}

expectName('a valid file is accepted', () => parseTarget(web, 'fixture'), 'web-one');
reject('a missing field is rejected', { scope: undefined }, /scope: (Required|Invalid input)/);
reject('a file with no surface is rejected', { ui: undefined }, /at least one surface/);
expectName(
  'addresses per environment are accepted',
  () => parseTarget({ ...web, environments: { stg: { ui: 'https://stg.example' } } }, 'fixture'),
  'web-one'
);
reject(
  'a secret in an environment entry is rejected',
  { environments: { stg: { ui: 'https://stg.example', token: 'abc' } } },
  /Unrecognized key.*token/
);
reject(
  'a non-URL address in an environment is rejected',
  { environments: { stg: { ui: 'stg.example' } } },
  /environments\.stg\.ui/
);
reject('an unknown key is rejected', { password: 'hunter2' }, /Unrecognized key.*password/);
reject(
  'a secret value where a variable name belongs is rejected',
  { auth: { ...web.auth, passwordEnv: 'secret_value' } },
  /passwordEnv: must name an environment variable/
);
reject(
  'a secret key inside auth is rejected',
  { auth: { ...web.auth, password: 'hunter2' } },
  /Unrecognized key.*password/
);
reject(
  'credentials embedded in a URL are rejected',
  { ui: { ...web.ui, baseUrl: 'https://user:pass@one.example' } },
  /must not embed credentials/
);

expectName('one match is picked', () => pickTarget([web, service], 'api'), 'service');
expectThrow(
  'two matches fail, listing them',
  () => pickTarget([web, otherWeb], 'ui'),
  /\(web-one, web-two\); set TARGET/
);
expectThrow(
  'no match names the surface',
  () => pickTarget([web], 'api'),
  /declares an? api surface/
);
expectName(
  'TARGET picks one of two',
  () => pickTarget([web, otherWeb], 'ui', 'web-two'),
  'web-two'
);
expectThrow(
  'an unknown TARGET fails',
  () => pickTarget([web], 'ui', 'nope'),
  /TARGET=nope has no target file/
);
expectThrow(
  'a TARGET without the surface fails',
  () => pickTarget([web, service], 'api', 'web-one'),
  /declares no api surface/
);

reject(
  'an expected status without a reason is rejected',
  {
    ui: {
      ...web.ui,
      keyPages: [{ path: '/', requiresLogin: false, expectStatus: { status: 404 } }],
    },
  },
  /expectStatus\.reason: (Required|Invalid input)/
);
reject(
  'a known defect without a reason is rejected',
  { knownDefects: [{ check: 'accessibility', rule: 'label', recordedOn: '2026-01-01' }] },
  /knownDefects\.0\.reason: (Required|Invalid input)/
);
reject(
  'a known defect for a check that cannot use it is rejected',
  { knownDefects: [{ check: 'smoke', rule: 'x', reason: 'y', recordedOn: '2026-01-01' }] },
  /knownDefects\.0\.check/
);

const known = [
  {
    check: 'accessibility' as const,
    rule: 'label',
    selectors: ['#a', '.b'],
    reason: 'r',
    recordedOn: '2026-01-01',
  },
];
const finding = (rule: string) => ({ page: '/', rule, impact: 'serious', nodes: 1 });

function expectSplit(
  label: string,
  rules: string[],
  seen: string[],
  fresh: string,
  stale: string,
  changed = ''
): void {
  void test(label, () => {
    const nodes = seen.map((selector) => ({ rule: 'label', selector }));
    const result = splitKnown(rules.map(finding), nodes, known);
    const actual = [
      result.fresh.map((item) => item.rule),
      result.stale.map((item) => item.rule),
      result.changed.map((item) => item.message),
    ].join('|');
    assert.equal(actual, `${fresh}|${stale}|${changed}`);
  });
}

const both = ['#a', '.b'];
expectSplit('a listed defect is not new', ['label'], both, '', '');
expectSplit('a new rule is reported', ['label', 'color-contrast'], both, 'color-contrast', '');
expectSplit('an entry whose defect is gone is stale', [], [], '', 'label');
expectSplit('listed selectors pass in whichever bucket reports them', [], both, '', '');
expectSplit('a selector outside the set fails', [], [...both, '#new'], '', '', 'not listed: #new');
expectSplit(
  'a listed selector no longer reported fails',
  [],
  ['#a'],
  '',
  '',
  'no longer found: .b'
);
reject(
  'a known defect without selectors is rejected',
  { knownDefects: [{ check: 'accessibility', rule: 'x', reason: 'y', recordedOn: '2026-01-01' }] },
  /knownDefects\.0\.selectors: (Required|Invalid input)/
);

const axeRule = (id: string, ...selectors: string[]) => ({
  id,
  nodes: selectors.map((selector) => ({ target: [selector] })),
});
void test('known-defect nodes are listed with their axe bucket, and only those', () => {
  const results = {
    violations: [axeRule('label', '#a'), axeRule('other', '#z')],
    incomplete: [axeRule('label', '.b')],
  };
  assert.deepEqual(
    knownDefectNodes('/p', results, known).map((node) => node.line),
    ['/p label [violations] #a', '/p label [incomplete] .b']
  );
});

function expectReport(label: string, lines: string[], listed: typeof known, want: string): void {
  void test(label, async () => {
    const attached: string[] = [];
    const testInfo = {
      attach: async (name: string, options: { body: string }) => {
        attached.push(`${name}=${options.body}`);
      },
    };
    await reportKnownNodes(testInfo as unknown as TestInfo, lines, listed);
    assert.equal(attached.join(), want);
  });
}

expectReport('node lines are attached', ['a', 'b'], known, 'known-defect-nodes=a\nb');
expectReport('no nodes is stated', [], known, 'known-defect-nodes=none found');
expectReport('nothing is attached without known defects', ['a'], [], '');

function expectFound(label: string, content: string, count: number): void {
  void test(label, () => assert.equal(hardcodedOrigins(content).length, count));
}

expectFound('a protocol-relative origin is caught', "baseURL: '//one.example',", 1);
expectFound('a compose default without a scheme is caught', 'X: ${X:-//one.example}', 1);
expectFound('comments and globs are not origins', "//note\n// note\ntestMatch: '**/*.setup.ts'", 0);

const keyed: Target = {
  ...service,
  auth: { method: 'apiKey', header: 'X-Token', keyEnv: 'SERVICE_KEY' },
};
void test('the key header and value come from the target file and its env var', () =>
  assert.deepEqual(apiKeyOf(keyed, { SERVICE_KEY: 'k1' }), { header: 'X-Token', value: 'k1' }));
expectThrow(
  'an empty key variable is a clear error',
  () => apiKeyOf(keyed, {}),
  /SERVICE_KEY is empty.*X-Token/
);
expectThrow(
  'a blank key variable is a clear error',
  () => apiKeyOf(keyed, { SERVICE_KEY: '  ' }),
  /SERVICE_KEY is empty/
);
expectThrow('a target without apiKey auth is refused', () => apiKeyOf(service, {}), /not apiKey/);

// A target file that fails to load must be reported as a failed case.
const attempt = (load: () => Promise<Target[]>) =>
  load().then(
    (targets) => ({ targets, error: undefined }),
    (error: unknown) => ({ targets: [] as Target[], error })
  );
const own = await attempt(loadTargets);
const examples = await attempt(loadExampleTargets);
void test(`own target files are valid (${own.targets.map((t) => t.name).join(', ') || 'none'})`, () =>
  assert.ifError(own.error));
void test(`example target files are valid (${examples.targets.map((t) => t.name).join(', ') || 'none'})`, () => {
  assert.ifError(examples.error);
  assert.equal(new Set(examples.targets.map((t) => t.name)).size, examples.targets.length);
});
void test('a normal run never loads an example target', () => {
  const own_ = new Set(own.targets.map((t) => t.name));
  assert.deepEqual(
    examples.targets.map((t) => t.name).filter((name) => own_.has(name)),
    []
  );
});
for (const example of exampleNames()) {
  void test(`EXAMPLE=${example} loads that example only`, async () => {
    process.env.EXAMPLE = example;
    try {
      assert.deepEqual(
        (await loadTargets()).map((t) => t.name),
        [example]
      );
    } finally {
      delete process.env.EXAMPLE;
    }
  });
}
void test('TARGET naming an example points at EXAMPLE', () => {
  const [name] = exampleNames();
  if (name) assert.throws(() => pickTarget([web], 'ui', name), new RegExp(`EXAMPLE=${name}`));
});

void test('a session file is per app, and per environment when ENV is set', () => {
  assert.equal(sessionFile('one', undefined), 'playwright/.auth/one.json');
  assert.equal(sessionFile('one', 'stg'), 'playwright/.auth/one-stg.json');
  assert.notEqual(sessionFile('one', 'a'), sessionFile('two', 'a'));
  assert.notEqual(sessionFile('one', 'a'), sessionFile('one', 'b'));
});

void test('only the secret variable of a login or key is named, never a value', () => {
  assert.deepEqual(secretNames(web), ['APP_PASSWORD']);
  assert.deepEqual(secretNames(keyed), ['SERVICE_KEY']);
  assert.deepEqual(secretNames(service), []);
});

const formLogin: Target = {
  ...service,
  auth: { method: 'form', loginPath: '/login', usernameEnv: 'APP_USER', passwordEnv: 'APP_PW' },
};
for (const [target, trace] of [
  [service, 'retain-on-failure'],
  [formLogin, 'off'],
  [keyed, 'off'],
] as const) {
  const { method } = target.auth;
  void test(`an API run with auth ${method} has trace ${trace}`, () =>
    assert.equal(traceFor(target), trace));
  void test(`secretSafe turns the trace off with auth ${method}`, () => {
    const used: unknown[] = [];
    secretSafe({ use: (options: unknown) => used.push(options) }, target);
    assert.deepEqual(used, [{ trace: 'off' }]);
  });
}

void test('the redact reporter scrubs a secret from errors, step titles and attachments', () => {
  process.env.EVAL_SECRET = 'eval-secret-value';
  const reporter = new RedactReporter({ envNames: ['EVAL_SECRET'] });
  const result = {
    errors: [{ message: 'typed eval-secret-value' }],
    steps: [{ title: 'Fill "eval-secret-value"', steps: [] }],
    attachments: [
      { contentType: 'text/markdown', body: Buffer.from('- textbox: eval-secret-value') },
    ],
  };
  reporter.onTestEnd({} as never, result as never);
  assert.ok(!JSON.stringify(result).includes('eval-secret-value'));
  assert.match(result.steps[0].title, /\[redacted\]/);
  delete process.env.EVAL_SECRET;
});
