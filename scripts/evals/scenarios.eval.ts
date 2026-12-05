import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { scenarios, scenarioProblems } from './vocabulary';

// Scenario quality (L3-03): structure only, not whether the scenario is a good idea.

const weak = scenarios(fs.readFileSync('scripts/evals/fixtures/weak-scenarios.md', 'utf-8'));
void test('there are weak fixtures', () => assert.equal(weak.length, 7));
for (const { id, title, body } of weak) {
  void test(`rejects ${id}: ${title}`, () => assert.notDeepEqual(scenarioProblems(body), []));
}

for (const { id, body } of scenarios(fs.readFileSync('specs/saucedemo.plan.md', 'utf-8'))) {
  void test(`accepts reference ${id}`, () => assert.deepEqual(scenarioProblems(body), []));
}
