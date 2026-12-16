import { exampleNames } from './target.helper';

// Where a suite's tests and screenshots live, relative to config/ (docs/INTENT.md §2).
// The user's own tests are tests/<suite>; EXAMPLE=<app> points at examples/<app>/tests/<suite>.
// Audit and baseline specs are generic and stay in tests/ for both.

export type Suite = 'ui' | 'api' | 'visual' | 'audit';

function root(): string {
  const example = process.env.EXAMPLE;
  if (!example) return '..';
  if (!exampleNames().includes(example)) {
    throw new Error(`EXAMPLE=${example} has no folder in examples/`);
  }
  return `../examples/${example}`;
}

export function testDirFor(suite: Suite): string {
  const generic = suite === 'audit' || (suite === 'visual' && Boolean(process.env.BASELINE_RUN));
  if (generic) return `../tests/${suite}`;
  // Your own UI and API tests live in one folder per target, and each target has its own URL.
  const target = process.env.EXAMPLE || suite === 'visual' ? undefined : process.env.TARGET;
  return `${root()}/tests/${suite}${target ? `/${target}` : ''}`;
}

// Screenshots stay with the app they belong to, baselines included.
export function snapshotDirFor(): string {
  return `${root()}/tests/visual/snapshots`;
}
