import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { exampleNames } from '../helpers/target.helper';

// Runs one example app on request: npm run example -- <app> [ui] [api] [audit] [visual] [baseline]
// With no suite named: every suite the example has tests for, else its baseline. The visual
// suite is only run when named (its screenshots are recorded in Docker, see docs/USING.md).

const [app, ...named] = process.argv.slice(2);
const apps = exampleNames();
if (!app || !apps.includes(app)) {
  console.error(`Name an example: npm run example -- <app> (found: ${apps.join(', ') || 'none'})`);
  process.exit(1);
}
const SUITES = ['ui', 'api', 'audit', 'visual', 'baseline'];
const unknown = named.filter((name) => !SUITES.includes(name));
if (unknown.length > 0) {
  console.error(`Unknown suite ${unknown.join(', ')} (choose from ${SUITES.join(', ')})`);
  process.exit(1);
}

const has = (suite: string) =>
  fs.existsSync(`examples/${app}/tests/${suite}`) &&
  fs.readdirSync(`examples/${app}/tests/${suite}`).some((name) => name.endsWith('.ts'));
const suites =
  named.length > 0
    ? named
    : [...['ui', 'api'].filter(has), ...(has('ui') ? ['audit'] : [])].concat(
        has('ui') || has('api') ? [] : ['baseline']
      );

const env = { ...process.env, EXAMPLE: app };
let failed = false;
for (const suite of suites) {
  console.log(`\n== ${app}: ${suite} ==`);
  const argv =
    suite === 'baseline'
      ? ['tsx', 'scripts/baseline.ts']
      : [
          'playwright',
          'test',
          `--config=config/playwright.${suite}.config.ts`,
          ...(suite === 'ui' ? ['--project=chromium', '--project=chromium-authenticated'] : []),
          ...(suite === 'audit' ? ['--project=audit-chrome'] : []),
        ];
  const run = spawnSync('npx', argv, { stdio: 'inherit', env });
  failed ||= run.status !== 0;
}
process.exit(failed ? 1 : 0);
