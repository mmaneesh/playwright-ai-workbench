import type { Page, Response, TestInfo } from '@playwright/test';
import type { Target } from '../types/schemas/target.schema';
import { credentialsFromEnv, formAuth, signIn } from './login.helper';
import { loadTargets, pickTarget } from './target.helper';

// What the baseline specs share. Every fact comes from the target file; no target is named.

export type UiTarget = Target & { ui: NonNullable<Target['ui']> };
export type KeyPage = UiTarget['ui']['keyPages'][number];
export type KnownDefect = NonNullable<Target['knownDefects']>[number];
export type Finding = { page: string; rule: string; impact: string; nodes: number };

export async function baselineTarget(): Promise<UiTarget> {
  return pickTarget(await loadTargets(), 'ui', process.env.TARGET) as UiTarget;
}

const signedIn = new WeakSet<Page>();

export async function openKeyPage(
  page: Page,
  target: UiTarget,
  keyPage: KeyPage
): Promise<Response | null> {
  if (keyPage.requiresLogin && !signedIn.has(page)) {
    const auth = formAuth(target);
    await signIn(page, auth, credentialsFromEnv(auth));
    signedIn.add(page);
  }
  const response = await page.goto(keyPage.path, { waitUntil: 'load' });
  // locator-reason: any page has a body; this waits for it to show some text
  await page.locator('body').filter({ hasText: /\S/ }).waitFor();
  return response;
}

// Empty when the status is acceptable. An expected status must match exactly, so a
// stale expectation fails.
export function statusProblem(response: Response | null, keyPage: KeyPage): string {
  const status = response?.status() ?? 0;
  const expected = keyPage.expectStatus;
  if (expected) {
    console.log(`${keyPage.path}: expects HTTP ${expected.status} - ${expected.reason}`);
    return status === expected.status ? '' : `HTTP ${status}, expected ${expected.status}`;
  }
  return status > 0 && status < 400 ? '' : `HTTP ${status}`;
}

export function splitKnown(
  findings: Finding[],
  known: KnownDefect[]
): { fresh: Finding[]; stale: KnownDefect[]; changed: { rule: string; message: string }[] } {
  const count = (rule: string): number =>
    findings.filter((finding) => finding.rule === rule).reduce((sum, f) => sum + f.nodes, 0);
  return {
    fresh: findings.filter((finding) => !known.some((defect) => defect.rule === finding.rule)),
    stale: known.filter((defect) => count(defect.rule) === 0),
    changed: known
      .filter((defect) => count(defect.rule) > 0 && count(defect.rule) !== defect.nodes)
      .map(({ rule, nodes }) => ({ rule, message: `expected ${nodes}, found ${count(rule)}` })),
  };
}

type AxeRule = { id: string; nodes: { target: unknown[] }[] };

// Every element behind a listed rule, with the axe bucket it landed in. For reading
// only: the pass or fail count still comes from violations.
export function knownDefectNodes(
  path: string,
  results: { violations: AxeRule[]; incomplete: AxeRule[] },
  known: KnownDefect[]
): string[] {
  return (['violations', 'incomplete'] as const).flatMap((bucket) =>
    results[bucket]
      .filter((rule) => known.some((defect) => defect.rule === rule.id))
      .flatMap((rule) =>
        rule.nodes.map((node) => `${path} ${rule.id} [${bucket}] ${node.target.join(' ')}`)
      )
  );
}

// Printed for the CI log and attached for the report; nothing when no defect is listed.
export async function reportKnownNodes(
  testInfo: TestInfo,
  lines: string[],
  known: KnownDefect[]
): Promise<void> {
  if (known.length === 0) return;
  const body = lines.join('\n') || 'none found';
  console.log(`Known-defect nodes:\n${body}`);
  await testInfo.attach('known-defect-nodes', { body, contentType: 'text/plain' });
}
