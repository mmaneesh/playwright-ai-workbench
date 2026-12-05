import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { scenarios } from './vocabulary';
// Per docs/INTENT.md §4, Stage 3: structure and wording only, not whether the values are true.
function problems(body: string): string[] {
  const text = /^- Test case: (.*(?:\n(?!- |\n).*)*)/m.exec(body)?.[1] ?? '';
  const steps = text.split(/(?:^| )\d+\) /).filter((step) => step.trim() !== '');
  const checks: [boolean, string][] = [
    [steps.length > 0, 'no test case'],
    [steps.every((step) => step.includes('-> expect:')), 'a step with no expected result'],
    [!/-> expect:\s*$/m.test(text), 'an empty expected result'],
    [!/\b(valid|invalid|correct|appropriate)\b/i.test(text), 'a vague value'],
    [!/<[a-z][^>]*>/i.test(text), 'a placeholder'],
  ];
  return checks.filter(([ok]) => !ok).map(([, problem]) => problem);
}

const read = (file: string) => scenarios(fs.readFileSync(file, 'utf-8'));
for (const { id, title, body } of read('scripts/evals/fixtures/weak-testcases.md')) {
  void test(`rejects ${id}: ${title}`, () => assert.notDeepEqual(problems(body), []));
}
for (const { id, body } of read('specs/saucedemo.plan.md')) {
  void test(`accepts reference ${id}`, () => assert.deepEqual(problems(body), []));
}
