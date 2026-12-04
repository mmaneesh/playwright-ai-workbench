import type { TestInfo } from '@playwright/test';
import { knownDefectNodes, reportKnownNodes, splitKnown } from '../../helpers/baseline.helper';
import { loadTargets, parseTarget, pickTarget } from '../../helpers/target.helper';
import type { Target } from '../../types/schemas/target.schema';
import { hardcodedOrigins, originsOf } from '../targets/sync-origins';

// Schema and resolver cases for the target files (docs/INTENT.md §13). The fixtures
// are invented; the last case validates every real specs/*.target.ts.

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

let failures = 0;

function expectThrow(label: string, run: () => unknown, message: RegExp): void {
  try {
    run();
  } catch (error) {
    const actual = error instanceof Error ? error.message : String(error);
    if (message.test(actual)) return console.log(`  PASS: ${label}`);
    failures++;
    return console.error(`  FAIL: ${label} - wrong message: ${actual}`);
  }
  failures++;
  console.error(`  FAIL: ${label} - was accepted`);
}

function expectName(label: string, run: () => Target, name: string): void {
  try {
    const actual = run().name;
    if (actual === name) return console.log(`  PASS: ${label}`);
    failures++;
    console.error(`  FAIL: ${label} - picked ${actual}`);
  } catch (error) {
    failures++;
    console.error(`  FAIL: ${label} - ${error instanceof Error ? error.message : String(error)}`);
  }
}

function reject(label: string, change: object, message: RegExp): void {
  expectThrow(label, () => parseTarget({ ...web, ...change }, 'fixture'), message);
}

console.log('Running target-file eval...');

expectName('a valid file is accepted', () => parseTarget(web, 'fixture'), 'web-one');
reject('a missing field is rejected', { scope: undefined }, /scope: Required/);
reject('a file with no surface is rejected', { ui: undefined }, /at least one surface/);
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

expectThrow(
  'an unconfirmed origin is refused',
  () => originsOf([web]),
  /web-one has no originConfirmedOn/
);

reject(
  'an expected status without a reason is rejected',
  {
    ui: {
      ...web.ui,
      keyPages: [{ path: '/', requiresLogin: false, expectStatus: { status: 404 } }],
    },
  },
  /expectStatus\.reason: Required/
);
reject(
  'a known defect without a reason is rejected',
  { knownDefects: [{ check: 'accessibility', rule: 'label', recordedOn: '2026-01-01' }] },
  /knownDefects\.0\.reason: Required/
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
  const result = splitKnown(
    rules.map(finding),
    seen.map((selector) => ({ rule: 'label', selector })),
    known
  );
  const actual = [
    result.fresh.map((item) => item.rule),
    result.stale.map((item) => item.rule),
    result.changed.map((item) => item.message),
  ].join('|');
  if (actual === `${fresh}|${stale}|${changed}`) return console.log(`  PASS: ${label}`);
  failures++;
  console.error(`  FAIL: ${label} - got ${actual}`);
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
  /knownDefects\.0\.selectors: Required/
);

const axeRule = (id: string, ...selectors: string[]) => ({
  id,
  nodes: selectors.map((selector) => ({ target: [selector] })),
});
const listed = knownDefectNodes(
  '/p',
  {
    violations: [axeRule('label', '#a'), axeRule('other', '#z')],
    incomplete: [axeRule('label', '.b')],
  },
  known
);
const wanted = ['/p label [violations] #a', '/p label [incomplete] .b'];
if (listed.map((node) => node.line).join() === wanted.join()) {
  console.log('  PASS: known-defect nodes are listed with their axe bucket, and only those');
} else {
  failures++;
  console.error(
    `  FAIL: known-defect node listing - got ${listed.map((node) => node.line).join('; ')}`
  );
}

async function expectReport(label: string, lines: string[], listed: typeof known, want: string) {
  const attached: string[] = [];
  const testInfo = {
    attach: async (name: string, options: { body: string }) => {
      attached.push(`${name}=${options.body}`);
    },
  };
  await reportKnownNodes(testInfo as unknown as TestInfo, lines, listed);
  if (attached.join() === want) return console.log(`  PASS: ${label}`);
  failures++;
  console.error(`  FAIL: ${label} - attached "${attached.join()}"`);
}

await expectReport('node lines are attached', ['a', 'b'], known, 'known-defect-nodes=a\nb');
await expectReport('no nodes is stated', [], known, 'known-defect-nodes=none found');
await expectReport('nothing is attached without known defects', ['a'], [], '');

function expectFound(label: string, content: string, count: number): void {
  const found = hardcodedOrigins(content);
  if (found.length === count) return console.log(`  PASS: ${label}`);
  failures++;
  console.error(`  FAIL: ${label} - found ${found.length}`);
}

expectFound('a protocol-relative origin is caught', "baseURL: '//one.example',", 1);
expectFound('a compose default without a scheme is caught', 'X: ${X:-//one.example}', 1);
expectFound('comments and globs are not origins', "//note\n// note\ntestMatch: '**/*.setup.ts'", 0);

try {
  const targets = await loadTargets();
  if (targets.length === 0) throw new Error('no specs/*.target.ts files found');
  console.log(`  PASS: real target files are valid (${targets.map((t) => t.name).join(', ')})`);
} catch (error) {
  failures++;
  console.error(`  FAIL: real target files - ${error instanceof Error ? error.message : error}`);
}

if (failures > 0) {
  console.error(`\n${failures} target eval case(s) failed.`);
  process.exit(1);
}
console.log('\nAll target eval cases passed.');
