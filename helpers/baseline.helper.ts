import type { Page, Response, TestInfo } from '@playwright/test';
import type { Target } from '../types/schemas/target.schema';
import { credentialsFromEnv, formAuth, signIn } from './login.helper';
import { loadTargets, pickTarget } from './target.helper';

// What the baseline specs share. Every fact comes from the target file; no target is named.

export type UiTarget = Target & { ui: NonNullable<Target['ui']> };
export type KeyPage = UiTarget['ui']['keyPages'][number];
export type KnownDefect = NonNullable<Target['knownDefects']>[number];
export type Finding = { page: string; rule: string; impact: string; nodes: number };

const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor'];
const PAGE_WIDTH = 60;

// A long path keeps both ends: the start says where it is, the end says which one.
function shorten(text: string): string {
  if (text.length <= PAGE_WIDTH) return text;
  const tail = 24;
  return `${text.slice(0, PAGE_WIDTH - tail - 3)}...${text.slice(-tail)}`;
}

// Audit findings as a plain-text table, critical first, then by page. Empty for none.
export function formatFindings(findings: Finding[]): string {
  if (findings.length === 0) return '';
  const rank = (impact: string): number => IMPACT_ORDER.indexOf(impact);
  const sorted = [...findings].sort(
    (a, b) =>
      rank(a.impact) - rank(b.impact) ||
      a.page.localeCompare(b.page) ||
      a.rule.localeCompare(b.rule)
  );
  const rows = [
    ['Page', 'Rule', 'Impact', 'Elements'],
    ...sorted.map((f) => [shorten(f.page), f.rule, f.impact, String(f.nodes)]),
  ];
  const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)));
  return rows
    .map((row) =>
      row
        .map((cell, column) => cell.padEnd(widths[column]))
        .join('  ')
        .trimEnd()
    )
    .join('\n');
}

// Prints the table during the run; nothing when there are no findings.
export function logFindings(heading: string, table: string): void {
  if (table) console.log(`${heading}\n${table}`);
}

// A failure message: the heading, then one line per item.
export function formatLines(heading: string, lines: string[]): string {
  return [heading, ...lines.map((line) => `- ${line}`)].join('\n');
}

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
  // eslint-disable-next-line playwright/no-networkidle -- no element of the app is known to wait for
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {});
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

export type KnownNode = { rule: string; selector: string; line: string };

// A listed rule is matched by its selector set over the key pages, not by a count:
// axe moves the same element between violations and incomplete across platforms.
export function splitKnown(
  findings: Finding[],
  nodes: Pick<KnownNode, 'rule' | 'selector'>[],
  known: KnownDefect[]
): { fresh: Finding[]; stale: KnownDefect[]; changed: { rule: string; message: string }[] } {
  const seen = (rule: string): string[] => [
    ...new Set(nodes.filter((node) => node.rule === rule).map((node) => node.selector)),
  ];
  const differences = ({ rule, selectors }: KnownDefect): { rule: string; message: string }[] => {
    const found = seen(rule);
    if (found.length === 0) return [];
    return [
      ...found.filter((s) => !selectors.includes(s)).map((s) => `not listed: ${s}`),
      ...selectors.filter((s) => !found.includes(s)).map((s) => `no longer found: ${s}`),
    ].map((message) => ({ rule, message }));
  };
  return {
    fresh: findings.filter((finding) => !known.some((defect) => defect.rule === finding.rule)),
    stale: known.filter((defect) => seen(defect.rule).length === 0),
    changed: known.flatMap(differences),
  };
}

type AxeRule = { id: string; nodes: { target: unknown[] }[] };

// Every element behind a listed rule, with the axe bucket it landed in.
export function knownDefectNodes(
  path: string,
  results: { violations: AxeRule[]; incomplete: AxeRule[] },
  known: KnownDefect[]
): KnownNode[] {
  return (['violations', 'incomplete'] as const).flatMap((bucket) =>
    results[bucket]
      .filter((rule) => known.some((defect) => defect.rule === rule.id))
      .flatMap((rule) =>
        rule.nodes.map((node) => {
          const selector = node.target.join(' ');
          return { rule: rule.id, selector, line: `${path} ${rule.id} [${bucket}] ${selector}` };
        })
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
