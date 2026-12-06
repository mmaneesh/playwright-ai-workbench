import { spawnSync } from 'node:child_process';

// npm run report [-- <folder>]: opens a saved HTML report (default: the last UI run).
// A free port is chosen, so a report from an earlier run cannot block this one.
const folder = process.argv[2] ?? 'playwright-report/ui';
const run = spawnSync('npx', ['playwright', 'show-report', '--port', '0', folder], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
process.exit(run.status ?? 1);
