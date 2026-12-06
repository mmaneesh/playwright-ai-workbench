import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Runs the evals that belong to an example app (examples/<app>/evals/*.eval.ts), each in
// its own process. With no examples it says so and passes: they are not part of a user's run.

const root = 'examples';
const files = fs.existsSync(root)
  ? fs
      .readdirSync(root, { recursive: true, encoding: 'utf-8' })
      .filter((file) => /^[^/\\]+[/\\]evals[/\\][^/\\]+\.eval\.ts$/.test(file))
      .sort()
      .map((file) => path.join(root, file))
  : [];

if (files.length === 0) console.log('No example evals found (no examples/<app>/evals/).');

let failed = false;
for (const file of files) {
  console.log(`\n== ${file} ==`);
  const run = spawnSync(process.execPath, ['--import', 'tsx', file], { stdio: 'inherit' });
  failed ||= run.status !== 0;
}
process.exit(failed ? 1 : 0);
