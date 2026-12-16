import '../helpers/env.helper';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { secretNames } from '../helpers/secret.helper';
import { loadTargets } from '../helpers/target.helper';

// Runs the baseline for one target on the existing configs (docs/INTENT.md §13):
// target-file URLs, one worker, retries off.

const targets = await loadTargets();
const target = targets.find((candidate) => candidate.name === process.env.TARGET);
if (!target) {
  const known = targets.map((candidate) => candidate.name).join(', ');
  const problem = process.env.TARGET ? `TARGET=${process.env.TARGET} has no target file` : '';
  console.error(`${problem || 'Set TARGET'} (available: ${known})`);
  process.exit(1);
}

const env = { ...process.env, BASELINE_RUN: '1' };
const redactNames = secretNames(target).join(',');
const results: string[] = [];
let failed = false;
let ran = 0;

function run(label: string, config: string, args: string[]): boolean {
  console.log(`\n== ${label} ==`);
  const command = ['playwright', 'test', `--config=config/playwright.${config}.config.ts`];
  const json = path.resolve('test-results', `baseline-${config}.json`);
  fs.rmSync(json, { force: true });
  // The redact reporter first: it scrubs this target's secrets from what a test leaves behind.
  const flags = [
    '--workers=1',
    '--retries=0',
    '--reporter=./helpers/redact.reporter.ts,list,html,json',
  ];
  const argv = [...command, ...flags, ...args];
  // Printed so a CI log shows the flags the run actually had.
  console.log(`$ npx ${argv.join(' ')}`);
  const { status } = spawnSync('npx', argv, {
    stdio: 'inherit',
    env: {
      ...env,
      REDACT_ENV_NAMES: redactNames,
      PLAYWRIGHT_HTML_OUTPUT_DIR: path.resolve('playwright-report', config),
      PLAYWRIGHT_HTML_OPEN: 'never',
      PLAYWRIGHT_JSON_OUTPUT_NAME: json,
    },
  });
  // Exit 0 with everything skipped proves nothing, so at least one test must pass.
  const passed = passedCount(json);
  const ok = status === 0 && passed > 0;
  ran++;
  failed ||= !ok;
  const why = status === 0 && !ok ? ': no test passed' : '';
  results.push(`${label}: ${ok ? 'passed' : `FAILED${why}`} (playwright-report/${config})`);
  return ok;
}

function passedCount(file: string): number {
  if (!fs.existsSync(file)) return 0;
  const report = JSON.parse(fs.readFileSync(file, 'utf-8')) as { stats: { expected: number } };
  return report.stats.expected;
}

type Suite = {
  suites?: Suite[];
  specs?: { file: string; tests: { status: string }[] }[];
};

// Did the page-load check pass? Accessibility and speed findings do not decide this.
function pagesLoad(file: string): boolean {
  if (!fs.existsSync(file)) return false;
  const specs = (suite: Suite): NonNullable<Suite['specs']> => [
    ...(suite.specs ?? []),
    ...(suite.suites ?? []).flatMap(specs),
  ];
  const smoke = specs(JSON.parse(fs.readFileSync(file, 'utf-8')) as Suite).filter((spec) =>
    spec.file.endsWith('baseline-smoke.spec.ts')
  );
  return (
    smoke.length > 0 && smoke.every((spec) => spec.tests.every((t) => t.status === 'expected'))
  );
}

function baselineImages(name: string): number {
  // Recorded with the app they belong to: an example's own folder, else the user's tests/.
  const home = process.env.EXAMPLE ? path.join('examples', process.env.EXAMPLE) : '.';
  const root = path.join(home, 'tests', 'visual', 'snapshots');
  if (!fs.existsSync(root)) return 0;
  const folder = ['baseline', name, process.platform].join(path.sep) + path.sep;
  return fs
    .readdirSync(root, { recursive: true, encoding: 'utf-8' })
    .filter((file) => file.includes(folder) && file.endsWith('.png')).length;
}

if (target.ui) {
  run('smoke, accessibility, performance', 'audit', ['--grep', '@baseline']);
  const healthy = pagesLoad(path.resolve('test-results', 'baseline-audit.json'));
  const first = baselineImages(target.name) === 0;
  // A broken page must never become the reference.
  if (first && !healthy) {
    results.push('first-visit visual: not recorded: the page-load check failed');
  } else {
    const update = `--update-snapshots=${first ? 'all' : 'none'}`;
    const ok = run('first-visit visual', 'visual', ['--grep', '@baseline', update]);
    if (first && ok) {
      results.push(`Recorded ${baselineImages(target.name)} baselines; nothing compared`);
    }
  }
} else {
  results.push('UI checks: not run: no ui surface declared');
}

// contractTests is relative to the app's own folder (an example's, else the repo root).
const contractTests = target.api?.contractTests;
if (contractTests) {
  run('api', 'api', [
    process.env.EXAMPLE ? `examples/${process.env.EXAMPLE}/${contractTests}` : contractTests,
  ]);
}
if (!contractTests) {
  const why = target.api ? 'no api.contractTests declared' : 'no api surface declared';
  results.push(`API checks: not run: ${why}`);
}

console.log(`\n== Baseline: ${target.name} ==\n${results.join('\n')}`);
if (ran === 0) console.error('Nothing ran.');
process.exit(failed || ran === 0 ? 1 : 0);
