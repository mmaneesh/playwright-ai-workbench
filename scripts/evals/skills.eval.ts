import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const STANDALONE_SKILLS = [
  'explore-app-and-find-bugs',
  'scenarios',
  'test-spec',
  'change',
  'heal',
  'pr-review',
];

void test('AGENTS.md defines the shared standalone skill entry rule', () => {
  const agents = fs.readFileSync('AGENTS.md', 'utf-8');
  assert.match(agents, /Standalone skill entry:/);
});

for (const skill of STANDALONE_SKILLS) {
  void test(`${skill} skill points to the shared entry rule without copying it`, () => {
    const content = fs.readFileSync(path.join('.agents/skills', skill, 'SKILL.md'), 'utf-8');
    assert.match(content, /standalone entry rule \(`AGENTS\.md`, "Everyday requests"\)/);
    assert.doesNotMatch(content, /originConfirmedOn/);
  });
}
