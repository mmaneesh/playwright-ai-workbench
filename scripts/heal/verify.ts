import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Only these may justify a changed expected value; the plan file may not.
const AUTHORITY =
  /^((specs|examples\/[\w-]+)\/[\w-]+\.target\.ts|(docs\/targets|examples\/[\w-]+)\/[\w-]+-defects\.md|(examples\/[\w-]+\/)?types\/schemas\/(?!target\.)[\w.-]+)$/;
const EXPECT_REMOVED = /^-(?!--).*(expect(\.\w+)?\(|\.to[A-Z]\w*\(|\.parse\(|\bz\.\w)/m;
const PARKED = /^\+(?!\+\+).*(test\.fail\(|\bretries\b)|^diff --git a\/config\//m;

// A quote missing from its source turns a heal verdict into ASK. Runs only when invoked.
export function verify(verdict: string, diff = '', changed: string[] = []) {
  const problems: string[] = [];
  let authority = false;
  const blocks = verdict.split(/^Evidence:.*$/m);
  if (blocks.length !== 2) problems.push('needs exactly one Evidence block');
  const decisions = [...verdict.matchAll(/^Decision:[ \t]*(.*)$/gm)].map((m) => m[1].trim());
  const decision = /^(FIX|ASK|FLAG)$/.exec(decisions.join())?.[1];
  if (!decision) problems.push('needs exactly one Decision: FIX, ASK or FLAG');
  const block = blocks[1]?.split(/^(?:Change|Verification|Needs):/m)[0];
  const lines = (block ?? '').split('\n').filter((line) => line.trim() !== '');
  for (const line of lines) {
    const [, quote, file] = /^- "(.+)" \(source: (.+)\)$/.exec(line.trim()) ?? [];
    const usable =
      quote &&
      !file.endsWith('.verdict.md') &&
      fs.statSync(file, { throwIfNoEntry: false })?.isFile();
    if (!quote) problems.push(`unreadable evidence line: ${line}`);
    else if (quote.length < 8) problems.push(`quote too short: "${quote}"`);
    else if (!usable || !fs.readFileSync(file, 'utf-8').includes(quote))
      problems.push(`"${quote}" not found in ${file}`);
    // A file the healer just edited cannot authorise the edit.
    else authority ||= AUTHORITY.test(file) && !changed.includes(file);
  }
  if (decision !== 'ASK') {
    if (lines.length === 0) problems.push('no evidence');
    const [, run = ''] = verdict.split(/^(?:Verification|Browsers|Needs):/m);
    const [own, others = ''] = run.split('others:');
    const bad = /\b[1-9]\d* (failed|flaky|interrupted|did not run)|not (checked|run)/;
    const clean = (part: string) => !bad.test(part) && /\b[1-9]\d* passed/.test(part);
    const thrice = own.includes('--repeat-each=3') && Number(/(\d+) passed/.exec(own)?.[1]) >= 3;
    const fixed = thrice && clean(own) && clean(others);
    const ok = decision === 'FLAG' ? /\b[1-9]\d* failed/.test(own) : fixed;
    if (!ok) problems.push('not verified');
    if (PARKED.test(diff)) problems.push('the diff parks or retries a test, or edits config');
    if (EXPECT_REMOVED.test(diff) && !authority) {
      problems.push('expect() changed without a contract, target file or defect entry');
    }
  }
  if (!problems.length) return { text: verdict, problems };
  const rest = verdict.replace(/^(## Heal verdict|Decision:.*)\n?/gm, '').trimEnd();
  const text = `## Heal verdict\nDecision: ASK\n${rest}\nNot verified: ${problems.join('; ')}\n`;
  return { text, problems };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = [
    'tests',
    'page-objects',
    'fixtures',
    'helpers',
    'test-data',
    'types',
    'config',
    'examples',
  ];
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf-8' });
  // Every changed or new file, so that none of them can authorise the edit.
  const changed = git('status', '--porcelain', '-uall')
    .split('\n')
    .map((line) => line.slice(3));
  const diff = git('diff', 'HEAD', '--', ...code);
  const { text, problems } = verify(fs.readFileSync(process.argv[2], 'utf-8'), diff, changed);
  console.log(text);
  process.exitCode = Math.min(problems.length, 1);
}
