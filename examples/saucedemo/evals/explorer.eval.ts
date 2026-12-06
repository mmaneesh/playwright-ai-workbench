import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

// A regression guard on recorded findings, not a live re-run of the explorer (that
// needs a real LLM and a browser): it fails if the plan ever loses a known finding.

const content = fs.readFileSync('examples/saucedemo/saucedemo.plan.md', 'utf-8');

const expectations: [string, RegExp][] = [
  [
    "problem_user's broken image finding is recorded (SC-008/DEF-002)",
    /SC-008.*problem_user.*broken placeholder image/is,
  ],
  ['DEF-002 is in the Not-covered-free scenario list with a status', /DEF-002.*Accepted/is],
  [
    "error_user's uncaught exception finding is recorded (SC-010/DEF-003)",
    /SC-010.*error_user.*uncaught exception/is,
  ],
  ['DEF-003 is recorded with a status', /DEF-003.*Accepted/is],
  ['the known checkout defect DEF-001 is still recorded (SC-006)', /SC-006[\s\S]*?DEF-001/i],
  [
    'performance_glitch_user and visual_user are explicitly Not covered, not silently dropped',
    /performance_glitch_user.*timing[\s\S]*visual_user.*layout/is,
  ],
];

for (const [description, pattern] of expectations) {
  void test(description, () => assert.match(content, pattern));
}
