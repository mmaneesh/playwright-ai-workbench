import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

// Self-tests for the docs checker: copy the repository, break one thing, expect failure.

const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-eval-'));
const SKIP = /^(node_modules|\.git|\.env|test-results|playwright-report)$/;
fs.cpSync('.', copy, { recursive: true, filter: (from) => !SKIP.test(path.basename(from)) });
// 'junction' needs no admin rights on Windows and is ignored elsewhere.
fs.symlinkSync(path.resolve('node_modules'), path.join(copy, 'node_modules'), 'junction');
// A probe target of the copy's own, so the agnosticism case needs no example app.
fs.writeFileSync(
  path.join(copy, 'specs', 'probe-app.target.ts'),
  `import type { Target } from '../types/schemas/target.schema';
export default {
  name: 'probe-app',
  aliases: ['probe-app'],
  summary: 'probe',
  ui: { baseUrl: 'https://probe.example', keyPages: [{ path: '/', requiresLogin: false }] },
  database: { access: false },
  auth: { method: 'none' },
  constraints: [],
  scope: { included: ['home'], excluded: ['rest'] },
  originConfirmedOn: '2026-12-06',
  unknowns: [],
} satisfies Target;
`
);
after(() => fs.rmSync(copy, { recursive: true, force: true }));

function check(): { status: number | null; output: string } {
  const args = ['--import', 'tsx', 'scripts/guardrails/check-docs.ts'];
  const run = spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf-8' });
  return { status: run.status, output: run.stdout + run.stderr };
}

// A row with no replacement deletes the file instead.
type Row = [label: string, from: string | RegExp, to: string | null, message: RegExp];

// Each row breaks one thing in one file of the copy and names the message expected.
function rejects(file: string, rows: Row[]): void {
  // Cases on an example run only while that example is in the repository.
  if (file.startsWith('examples/') && !fs.existsSync(path.join(copy, file))) return;
  for (const [label, from, to, message] of rows) {
    void test(label, () => {
      const full = path.join(copy, file);
      const original = fs.readFileSync(full, 'utf-8');
      if (to === null) fs.rmSync(full);
      else {
        const broken = original.replace(from, to);
        assert.notEqual(broken, original, `${file} no longer contains ${from}`);
        fs.writeFileSync(full, broken);
      }
      const result = check();
      fs.writeFileSync(full, original);
      assert.equal(result.status, 1, result.output);
      assert.match(result.output, message);
    });
  }
}

const AUTO = '- Decision: `Automate`';
const SPEC_PATH = 'examples/saucedemo/tests/ui/login.spec.ts';
const NAMED = /SC-001.*does not name/;
const REASON = /SC-001.*reason/;
const SKIPPED = /SC-001.*skipped/;
const DONE = /cannot be Done/;
const gone = (label: string, message: RegExp): Row => [label, '', null, message];
const unknown = (label: string, value: string): Row => [label, 'Unknowns: none.', value, DONE];

void test('an unchanged copy passes', () => assert.equal(check().status, 0, check().output));
rejects('AGENTS.md', [
  ['a target name in AGENTS.md (L1-03)', '## Commands', 'probe-app\n## Commands', /probe-app/],
]);
rejects('.agents/skills/scenarios/SKILL.md', [
  ['a stage with no done condition', 'Stage 3 done when', 'Stage 3', /Stage 3 done when/],
]);
rejects('.agents/agents/explorer.md', [
  ['a renamed tour in the explorer', '1. Business', '1. Money', /Money District/],
]);
rejects('examples/saucedemo/saucedemo-defects.md', [
  ['one bad name of two oracles', ', Comparable products', ', Comparables', /Comparables/],
]);
rejects('examples/saucedemo/saucedemo.plan.md', [
  ['no Confidence Log', '## Confidence Log', '## Log', /has no "## Confidence Log"/],
  ['a Confidence Log with no entries', /^### (?=20)/gm, '', /no dated entries/],
  ['a confidence that is no number', 'Confidence: 7', 'Confidence: high', /no valid Confidence/],
  ['no Unknowns field', '- Unknowns: none.', '', /has no Unknowns field/],
  ['no Rationale field', '- Rationale:', '- Why:', /no Rationale field/],
  ['an entry with no Status', /^- Status: .*\n/m, '', /has no valid Status/],
  ['no Coverage map', '## Coverage map', '## Map', /has no "## Coverage map"/],
  [
    'a Coverage map with a bad status',
    /\| Tested(\s+\| In\s+\| `R-005`)/,
    '| Done$1',
    /Status "Done"/,
  ],
  [
    'a Coverage map naming a missing scenario',
    /`SC-007`(\s+\|\n\| Product)/,
    '`SC-099`$1',
    /SC-099.*not a scenario/,
  ],
  [
    'a risk with no scenario and no reason',
    '- Risk: `R-005`',
    '- Risk: `R-004`',
    /R-005 has no scenario and no "Not covered: R-005/,
  ],
  [
    'a "Not covered" line with a too-short reason says why it is rejected',
    '- Risk: `R-005`',
    '- Risk: `R-004`\n\nNot covered: R-005, no\n',
    /R-005 has a "Not covered" line the check rejects/,
  ],
  [
    'an Explored area with no Depth record row',
    /\| Login and locked-out account\s+\| Tried \(SC-001\)/,
    '| Sign-in help                | Tried (SC-001)',
    /Depth record has no row for "Login and locked-out account"/,
  ],
  [
    'a Depth record group that is neither Tried nor a reason',
    'Not tried: a failing sign-in request',
    'later',
    /Depth record row "Login and locked-out account" has "later" for Failure/,
  ],
  [
    'a Tried cell that names no scenario or evidence file',
    'Not tried: a failing sign-in request',
    'Tried',
    /says Tried but names no scenario/,
  ],
  [
    'a Tried cell that cites a scenario the plan does not have',
    'Not tried: a failing sign-in request',
    'Tried: SC-099',
    /cites SC-099, which is not a scenario in this plan/,
  ],
  [
    'a Tried cell that cites a file outside the evidence folder',
    'Not tried: a failing sign-in request',
    'Tried: README.md',
    /cites README\.md; evidence files are in docs\/targets\/evidence/,
  ],
  [
    'a Tried cell that cites an evidence file that is missing',
    'Not tried: a failing sign-in request',
    'Tried: docs/targets/evidence/missing.png',
    /cites docs\/targets\/evidence\/missing\.png, which does not exist/,
  ],
  [
    'a Done entry while an in-scope row is Not explored',
    /\| Tested(\s+\| In\s+\| `R-005`)/,
    '| Not explored$1',
    /says Done or no unknowns while an in-scope Coverage map row is not Tested/,
  ],
  ['Done below 8', 'Status: Needs review', 'Status: Done', DONE],
  unknown('Done with unknowns', 'Unknowns: one.'),
  unknown('Done with "none of it checked"', 'Unknowns: none of it checked'),
  unknown('Done with "none, except one"', 'Unknowns: none, except one'),
  unknown('Done with "none\n  but not the cart"', 'Unknowns: none\n  but not the cart'),
  ['two Status lines', '- Status: Needs', '- Status: Done\n- Status: Needs', /exactly one/],
  ['an unknown oracle in a spec', 'Oracle: Purpose', 'Oracle: Purposes', /Purposes/],
  ['a P0 spec that is missing', 'login.spec.ts`', 'gone.spec.ts`', /SC-001.*gone/],
  ['a spec that is not a test', SPEC_PATH, 'package.json', /SC-001.*not a spec/],
  ['an AUD scenario with no test', '### SC-001', '### AUD-001', /AUD-001/],
  [
    'a #### scenario is still checked',
    /### (SC-001[\s\S]*?)login\.spec\.ts/,
    '#### $1gone.spec.ts',
    /SC-001.*gone/,
  ],
  ['P0 not automated, no reason', AUTO, '- Decision: `Charter`', REASON],
  ['a placeholder reason', AUTO, '- Decision: `Not covered` (<reason>)', REASON],
  ['an unbackticked decision', AUTO, '- Decision: Automate (known-defect)', REASON],
  ...['p0', '**P0**', 'high', ''].map((v): Row => [
    `priority "${v}"`,
    'Priority: `P0`',
    `Priority: ${v}`,
    /SC-001.*priority/,
  ]),
  ...['### `SC-001`', '## SC-001', '##### SC-001', '### SC001'].map((v): Row => [
    `heading "${v}"`,
    '### SC-001',
    v,
    /not a scenario heading/,
  ]),
]);
rejects(SPEC_PATH, [
  ['a spec not naming its scenario', /SC-001/g, 'SC-x', NAMED],
  ['a commented-out spec', /^[\s\S]*$/, "// test('SC-001 x') 'SC-002 '\n", NAMED],
  ['a skipped test', 'test(', 'test.skip(', SKIPPED],
  ['a wrapped test.skip', 'test(', 'test\n.skip(', SKIPPED],
  ['describe.parallel.skip', 'test.describe(', 'test.describe.parallel.skip(', SKIPPED],
]);

// Valid plans that must still pass: a risk with a reason instead of a scenario, and an
// area that is Not explored but Out of this pass.
const PLAN = path.join(copy, 'examples/saucedemo/saucedemo.plan.md');
const valid: [string, [string, string][]][] = [
  [
    'a risk with a "Not covered" reason instead of a scenario passes',
    [
      ['- Risk: `R-005`', '- Risk: `R-004`'],
      [
        '## Not covered\n',
        '## Not covered\n\nNot covered: R-005, sorting is low risk and redundant.\n',
      ],
    ],
  ],
  [
    'a "Not covered" reason that starts with a short word passes',
    [
      ['- Risk: `R-005`', '- Risk: `R-004`'],
      ['## Not covered\n', '## Not covered\n\nNot covered: R-005, no scenario yet\n'],
    ],
  ],
  [
    'a plan whose Not explored rows are all Out of this pass passes',
    [['## Scenarios', '## Scenarios ']],
  ],
];
for (const [label, edits] of valid) {
  void test(label, () => {
    const original = fs.readFileSync(PLAN, 'utf-8');
    let edited = original;
    for (const [from, to] of edits) edited = edited.replace(from, to);
    assert.notEqual(edited, original);
    fs.writeFileSync(PLAN, edited);
    const result = check();
    fs.writeFileSync(PLAN, original);
    assert.equal(result.status, 0, result.output);
  });
}
rejects('AGENTS.md', [
  ['a missing doc reference', '## Commands', 'docs/NOPE.md\n## Commands', /missing file docs/],
  ['no digest section', '## Rules that cannot wait', '## Rules', /has no "Rules that cannot/],
  ['a digest citing a dead entry', 'D-017', 'D-999', /cites D-999/],
  gone('no AGENTS.md', /AGENTS\.md: missing/),
]);
const ENTRY = '| `D-002`';
rejects('docs/maintainers/LOG.md', [
  ['a duplicate log ID', '| `D-003`', ENTRY, /duplicate ID D-002/],
  ['an invalid log phase', '| All | Active', '| 9 | Active', /invalid phase/],
  ['an inactive log entry', '| Active |', '| Retired |', /has status "Retired"/],
  ['a log over its cap', ENTRY, `| \`D-900\` | - | All | Active | x |\n${ENTRY}`, /exceed the cap/],
]);
rejects('examples/saucedemo/saucedemo.target.ts', [
  [
    'an unconfirmed origin',
    'originConfirmedOn',
    '// originConfirmedOn',
    /has no originConfirmedOn/,
  ],
]);
rejects('.mcp.json', [['a tool version with no list', '@0.0.83', '@0.0.99', /no tool list for/]]);
rejects('scripts/guardrails/mcp-tool-allowlist.json', [
  ['a server with no allowlist', '"playwright"', '"other"', /has no entry in/],
]);
rejects('.claude/agents/explorer.md', [
  ['an undefined tool server', 'mcp__playwright__', 'mcp__nope__', /does not define/],
  ['an unknown tool', 'browser_navigate,', 'browser_nope,', /not in the known tool set/],
  ['agent bodies that differ', '## Stage 0', '## Stage zero', /body differs/],
]);
rejects('docker-compose.yml', [
  ['a hardcoded origin', /$/, '\n# https://hard.example\n', /hardcodes https:/],
]);
rejects('.claude/skills/explore-app-and-find-bugs/SKILL.md', [
  ['a skill copy that differs', /$/, 'x\n', /differs from .agents\/skills/],
  gone('a missing skill copy', /file list differs/),
]);
rejects('.claude/agents/verifier.md', [gone('a missing agent copy', /missing Claude copy/)]);
rejects('.agents/agents/verifier.md', [gone('a missing stage owner', /verifier\.md: missing$/m)]);
rejects('.agents/skills/test-spec/SKILL.md', [
  ['no Done section', '## Done / stop', '## Finished', /has no "## Done \/ stop/],
]);
rejects('.agents/agents/explorer.md', [
  ['a renamed dimension', 'Function, Data', 'Functions, Data', /lists "Structure, Functions/],
  ['a renamed oracle', 'World, History', 'Globe, History', /lists "Familiar problems/],
]);
rejects('GEMINI.md', [
  gone('a missing stub', /GEMINI\.md: missing/),
  ['a stub not pointing at AGENTS.md', /AGENTS\.md/g, 'X', /does not point at/],
  ['a stub that grew', /$/, '\n'.repeat(30), /under 25 lines/],
]);
