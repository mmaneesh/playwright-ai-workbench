import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { verify } from '../heal/verify';

// The verifier reads its sources relative to the working directory. The cases run in a
// scratch folder holding a sample target file, so they need no example app.
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'heal-eval-'));
fs.mkdirSync(path.join(scratch, 'specs'));
fs.writeFileSync(path.join(scratch, 'specs', 'sample.target.ts'), "name: 'sample'\n");
fs.writeFileSync(path.join(scratch, 'package.json'), '{"name": "playwright-ai-workbench"}\n');
const home = process.cwd();
process.chdir(scratch);
after(() => {
  process.chdir(home);
  fs.rmSync(scratch, { recursive: true, force: true });
});

const quote = '- "name: \'sample\'" (source: specs/sample.target.ts)';
const SELF = 'scripts/evals/fixtures/self.verdict.md';
const good = `Decision: FIX\nEvidence:\n${quote}\nChange: x\nVerification: run --repeat-each=3 -> 3 passed; others: all -> 8 passed\n`;
const bad: [label: string, from: string, to: string, reason: RegExp][] = [
  ['an invented quote', "name: 'sample'", 'name: invented', /not found/],
  ['a missing source', 'target.ts', 'gone.ts', /not found/],
  ['a FIX without evidence', quote, '', /no evidence/],
  ['an evidence line with no source', ' (source: specs/sample.target.ts)', '', /unreadable/],
  ['an unchecked FIX', '3 passed;', 'not checked;', /not verified/],
  ['a wrapped failure', '8 passed', '8 passed,\n2 failed', /not verified/],
  ['a FLAG that does not fail', 'FIX', 'FLAG', /not verified/],
  ['an unknown decision', 'FIX', 'MAYBE', /one Decision/],
  ['a verdict quoting itself', 'specs/sample.target.ts', SELF, /not found/],
  ['a FIX with no pass', '3 passed', '0 tests', /not verified/],
  ['no other tests run', '; others: all -> 8 passed', '', /not verified/],
  ['a second Evidence block', 'Change: x', 'Evidence:\n- "no such text here"', /one Evidence/],
  ['a one-character quote', "name: 'sample'", 'a', /too short/],
  ['one pass only', '3 passed', '1 passed', /not verified/],
  ['no repeat flag', ' --repeat-each=3', '', /not verified/],
  ['two decisions', 'Evidence:', 'Decision: FLAG\nEvidence:', /one Decision/],
];

const flag = good.replace('FIX', 'FLAG').replace('3 passed', '1 failed');
const unlaunched = `${good}Browsers: firefox could not launch, so it was not run\n`;
const accepted = {
  'an unlaunched browser': unlaunched,
  'a FIX': good,
  'a FLAG': flag,
  'no Change': good.replace('Change: x\n', ''),
};
for (const [label, text] of Object.entries(accepted)) {
  void test(`accepts ${label}`, () => assert.equal(verify(text).text, text));
}
for (const [label, from, to, reason] of bad) {
  void test(label, () => {
    const result = verify(good.replace(from, to));
    assert.match(result.text, /^Decision: ASK$/m);
    assert.match(result.problems.join(), reason);
  });
}

const other = good.replace(quote, '- "playwright-ai-workbench" (source: package.json)');
const edit = "-    await expect(title).toHaveText('Products');\n";
const diffs: [string, string, RegExp | null, string[]?][] = [
  [good, edit, null],
  [other, '-  const a = 1;\n+  expect(a);\n', null],
  [other, edit, /expect\(\) changed/],
  [other, "-      .toHaveText('Products');\n", /expect\(\) changed/],
  [other, '-    await expect(\n', /expect\(\) changed/],
  [good, "+  test.fail(true, 'flaky for now');\n", /parks or retries/],
  [good, '+  retries: 5,\n', /parks or retries/],
  [good, 'diff --git a/config/x.ts b/config/x.ts\n', /parks or retries/],
  [other, '-  status: z.enum(STATUSES),\n', /expect\(\) changed/],
  [other, '-  Schema.parse(body);\n', /expect\(\) changed/],
  [good, edit, /expect\(\) changed/, ['specs/sample.target.ts']],
];
diffs.forEach(([text, diff, reason, changed], index) => {
  void test(`diff case ${index + 1}`, () => {
    assert.match(verify(text, diff, changed).problems.join(), reason ?? /^$/);
  });
});
