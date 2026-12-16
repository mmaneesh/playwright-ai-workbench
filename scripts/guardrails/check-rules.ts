import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Violation {
  file: string;
  line?: number;
  rule: string;
  snippet: string;
}

const VIOLATION_RULES = [
  {
    id: 'NO_WAIT_FOR_TIMEOUT',
    pattern: /\.waitForTimeout\s*\(/,
    description:
      'Arbitrary sleeps (waitForTimeout) are forbidden by CORE_PRINCIPLES. Use web-first assertions or state predicates.',
  },
  {
    id: 'NO_SLEEP',
    // A timer that only resolves a promise. A timer with its own block of work is not one.
    pattern: /setTimeout\(\s*(\w+\s*,|\(\)\s*=>\s*\w+\(\))|timers\/promises/,
    description: 'A timer used as a sleep is forbidden. Wait for a real condition.',
  },
  {
    id: 'NO_ADDED_RETRIES',
    pattern: /\bretries\s*:(?!\s*0\b)/,
    description: 'Retries added in test code hide failures. Only the suite configs set them.',
  },
  {
    id: 'NO_FIXME',
    pattern: /\btest(\.describe(\.\w+)?)?\.fixme\(/,
    description: 'test.fixme() is forbidden: a failing test is reported, not parked.',
  },
  {
    id: 'NO_XPATH',
    // A quote immediately followed by // is an XPath locator - matched without
    // requiring the closing quote, since the old [^'"`]* middle broke on a
    // perfectly common XPath like "//button[@id='submit']" (embeds a quote
    // of the other kind, found by the eval in scripts/guardrails/check-rules.eval.ts).
    pattern: /(['"`])\/\/|xpath=/,
    description:
      'XPath locators are forbidden by CORE_PRINCIPLES. Use accessible queries (getByRole, getByLabel, getByText).',
  },
  {
    id: 'NO_ANY_TYPE',
    pattern: /:\s*any\b|\bas\s+any\b/,
    description:
      'The TypeScript "any" type is forbidden by CORE_PRINCIPLES. Use explicit types or Zod schemas.',
  },
  {
    id: 'NO_PSEUDO_GHERKIN',
    pattern: /test\.step\s*\(\s*['"`](?:GIVEN|WHEN|THEN)\b/i,
    description:
      'Pseudo-Gherkin prefixes (GIVEN/WHEN/THEN) are forbidden in test.step. Use natural action descriptions.',
  },
];

// Matched over the whole file, so a locator() argument wrapped onto the next line is
// still seen. Only string literals can be judged; a selector held in a variable is not.
const LOCATOR_CALL = /\blocator\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
const REASON = /^\/\/\s*locator-reason:\s*\S/;

// Assertions whose result is fixed when written: a value compared with itself, or a literal
// given a matcher it always satisfies.
const TEXT = String.raw`'[^'\\\n]*'|"[^"\\\n]*"`;
const LITERAL = String.raw`true|false|null|undefined|-?\d+(?:\.\d+)?|${TEXT}`;
const subject = (value: string) =>
  String.raw`\bexpect(?:\.soft)?\(\s*(?:${value})\s*(?:,\s*(?:${TEXT})\s*)?\)\s*\.`;
const VACUOUS = [
  subject(String.raw`(?<same>${LITERAL}|[A-Za-z_$][\w$.]*)`) +
    String.raw`(?:toBe|toEqual|toStrictEqual)\(\s*\k<same>\s*,?\s*\)`,
  subject('true') + 'toBeTruthy',
  subject(`false|null|undefined|0|''|""`) + 'toBeFalsy',
  subject('null') + 'toBeNull',
  subject('undefined') + 'toBeUndefined',
  subject(`true|false|null|\\d+|${TEXT}`) + 'toBeDefined',
];
const VACUOUS_ASSERTION = new RegExp(VACUOUS.join('|'), 'g');

function isComment(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*');
}

// The reason sits directly above the locator line, or above the statement it belongs to.
function hasReason(lines: string[], index: number): boolean {
  let start = index;
  while (start > 0 && lines[start].trim().startsWith('.')) start--;
  return [index, start].some((at) => REASON.test(lines[at - 1]?.trim() ?? ''));
}

function selectorRules(selector: string): string[] {
  if (/^(text|role|xpath)=/.test(selector)) return [];
  // Attribute values, quoted text and template holes may hold any character.
  const bare = selector
    .replace(/^css=/, '')
    .replace(/\$\{[^}]*\}/g, 'x')
    .replace(/\[(?:"[^"]*"|'[^']*'|[^\]])*\]/g, '[]')
    .replace(/"[^"]*"|'[^']*'/g, '');
  // Pseudo-class arguments are judged for classes and ids, but not for combinators.
  let outer = bare;
  while (/\([^()]*\)/.test(outer)) outer = outer.replace(/\([^()]*\)/g, '');
  const rules: string[] = [];
  if (outer.split(',').some((part) => /[\s>+~]/.test(part.trim()))) rules.push('NO_CSS_CHAIN');
  if (/\.[A-Za-z_-]/.test(bare)) rules.push('NO_CLASS_SELECTOR');
  if (bare.includes('#')) rules.push('NO_RAW_ID_LOCATOR');
  return rules;
}

function checkLocators(filePath: string, content: string): Violation[] {
  const lines = content.split('\n');
  return [...content.matchAll(LOCATOR_CALL)].flatMap((match) => {
    const index = content.slice(0, match.index).split('\n').length - 1;
    if (isComment(lines[index])) return [];
    return selectorRules(match[2])
      .filter((rule) => rule !== 'NO_RAW_ID_LOCATOR' || !hasReason(lines, index))
      .map((rule) => ({ file: filePath, line: index + 1, rule, snippet: lines[index].trim() }));
  });
}

export function checkContent(filePath: string, content: string): Violation[] {
  const violations: Violation[] = [];
  const lines = content.split('\n');

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
      return;
    }

    if (/(^|[\\/])page-objects[\\/]/.test(filePath) && /\bexpect(\.\w+)?\(/.test(line)) {
      violations.push({
        file: filePath,
        line: index + 1,
        rule: 'NO_PAGE_OBJECT_ASSERTION',
        snippet: trimmed,
      });
    }

    // CORE_PRINCIPLES.md, "Page object pattern": locators are fields, not getters.
    if (
      /(^|[\\/])page-objects[\\/]/.test(filePath) &&
      /^(?:(?:public|private|protected|static)\s+)*get\s+[A-Za-z_$][\w$]*\s*\(/.test(trimmed)
    ) {
      violations.push({
        file: filePath,
        line: index + 1,
        rule: 'NO_PAGE_OBJECT_GETTER',
        snippet: trimmed,
      });
    }

    for (const rule of VIOLATION_RULES) {
      if (rule.pattern.test(line)) {
        violations.push({
          file: filePath,
          line: index + 1,
          rule: rule.id,
          snippet: trimmed,
        });
      }
    }

    if (filePath.endsWith('.spec.ts')) {
      if (filePath.includes(path.join('tests', 'ui')) && line.includes("from '@playwright/test'")) {
        violations.push({
          file: filePath,
          line: index + 1,
          rule: 'USE_FIXTURE_IMPORTS',
          snippet: trimmed,
        });
      }
    }
  });

  violations.push(...checkAssertions(filePath, content));
  violations.push(...checkExpectedFailures(filePath, content));
  violations.push(...checkSecretSafe(filePath, content));
  return [...violations, ...checkLocators(filePath, content)];
}

// A spec that signs in with credentials from the environment (credentialsFromEnv, or a
// hand-written process.env read of a secret) or
// through the baseline helper (openKeyPage, which signs in when a page needs it) must call
// test.use({ trace: 'off' }), so it records no trace of what it typed. Setup files are covered by the
// `setup` project, and the helpers by the specs that call them, so only *.spec.ts is judged.
// A hand-written read of a secret-looking variable (process.env.APP_PASSWORD, or an indexed
// process.env[name], whose name cannot be judged) counts the same: the spec is about to type it.
const SIGNS_IN =
  /\b(credentialsFromEnv|openKeyPage)\s*\(|\bprocess\.env\.\w*(PASS|SECRET|TOKEN|KEY|CRED)\w*|\bprocess\.env\s*\[/i;
const TRACE_OFF = /\btest\.use\(\s*\{[^}]*\btrace\s*:\s*['"]off['"]/;

function checkSecretSafe(filePath: string, content: string): Violation[] {
  if (!filePath.endsWith('.spec.ts')) return [];
  const lines = content.split('\n');
  const code = lines.filter((line) => !isComment(line));
  if (TRACE_OFF.test(code.join('\n'))) return [];
  const index = lines.findIndex((line) => !isComment(line) && SIGNS_IN.test(line));
  if (index === -1) return [];
  return [
    {
      file: filePath,
      line: index + 1,
      rule: 'SECRET_SAFE_REQUIRED',
      snippet: lines[index].trim(),
    },
  ];
}

// Matched over the whole file, so a wrapped assertion is still seen.
function checkAssertions(filePath: string, content: string): Violation[] {
  const lines = content.split('\n');
  return [...content.matchAll(VACUOUS_ASSERTION)].flatMap((match) => {
    const line = content.slice(0, match.index).split('\n').length;
    if (isComment(lines[line - 1])) return [];
    const snippet = lines[line - 1].trim();
    return [{ file: filePath, line, rule: 'NO_VACUOUS_ASSERTION', snippet }];
  });
}

// Every failure after test.fail() counts as the known defect, so exactly one assertion (the
// defect's own) may follow it, up to the next test or hook.
const NEXT_TEST = /^[ \t]*test(\.(only|skip|fail|describe(\.\w+)?|(before|after)(Each|All)))?\(/m;

function checkExpectedFailures(filePath: string, content: string): Violation[] {
  if (!filePath.endsWith('.spec.ts')) return [];
  const lines = content.split('\n');
  const code = lines.map((line) => (isComment(line) ? '' : line)).join('\n');
  return [...code.matchAll(/\btest\.fail\(/g)].flatMap((match) => {
    const [body] = code.slice(match.index + match[0].length).split(NEXT_TEST);
    if (body.match(/\bexpect(\.soft|\.poll)?\(/g)?.length === 1) return [];
    const line = code.slice(0, match.index).split('\n').length;
    const snippet = lines[line - 1].trim();
    return [{ file: filePath, line, rule: 'ONE_ASSERTION_AFTER_TEST_FAIL', snippet }];
  });
}

function scanFile(filePath: string): Violation[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  return checkContent(filePath, content);
}

function checkJsonTestData(): Violation[] {
  const violations: Violation[] = [];
  // The user's own test-data/ and every example's examples/<app>/test-data/.
  const examples = fs.existsSync('examples')
    ? fs
        .readdirSync('examples', { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join('examples', entry.name, 'test-data'))
    : [];
  for (const dir of ['test-data', ...examples]) {
    const testDataDir = path.resolve(dir);
    if (!fs.existsSync(testDataDir)) continue;
    for (const entry of fs.readdirSync(testDataDir, { recursive: true })) {
      const entryStr = entry.toString();
      if (entryStr.endsWith('.json')) {
        violations.push({
          file: path.join(dir, entryStr),
          line: 1,
          rule: 'NO_JSON_TEST_DATA',
          snippet: 'JSON static data is forbidden. Use typed .ts files (as const) or factories.',
        });
      }
    }
  }
  return violations;
}

async function handleClaudeHook(): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.from(chunk));
  }
  const rawInput = Buffer.concat(chunks).toString('utf-8').trim();

  if (!rawInput) {
    process.exit(0);
  }

  try {
    const payload = JSON.parse(rawInput);
    const toolInput = payload.tool_input || {};
    const targetPath = (toolInput.path || toolInput.file_path || '').replace(/\\/g, '/');

    // Only inspect relevant code files
    if (!targetPath.endsWith('.ts') && !targetPath.endsWith('.json')) {
      process.exit(0);
    }

    // Check JSON in test-data
    if (targetPath.includes('test-data/') && targetPath.endsWith('.json')) {
      console.error(
        '\n🚫 [GUARDRAIL VIOLATION]: Static JSON test data is forbidden by CORE_PRINCIPLES.'
      );
      console.error('↳ Use typed TypeScript files with `as const` or dynamic factories instead.\n');
      process.exit(2);
    }

    let textToCheck = '';
    if (payload.tool_name === 'Write') {
      textToCheck = toolInput.content || '';
    } else if (payload.tool_name === 'Edit') {
      textToCheck = toolInput.new_string || '';
    } else if (payload.tool_name === 'MultiEdit' && Array.isArray(toolInput.edits)) {
      textToCheck = toolInput.edits
        .map((e: { new_string?: string }) => e.new_string || '')
        .join('\n');
    }

    // An Edit shows only a fragment, which cannot show whether the file turns tracing off.
    const violations = checkContent(targetPath, textToCheck).filter(
      (v) =>
        !['SECRET_SAFE_REQUIRED', 'ONE_ASSERTION_AFTER_TEST_FAIL'].includes(v.rule) ||
        payload.tool_name === 'Write'
    );

    if (violations.length > 0) {
      console.error(
        `\n🚫 [GUARDRAIL VIOLATION]: Intercepted ${violations.length} forbidden pattern(s) in proposed edit:`
      );
      for (const v of violations) {
        console.error(`  - Rule [${v.rule}]`);
        console.error(`    Snippet: "${v.snippet}"`);
      }
      console.error('\nRefer to CORE_PRINCIPLES.md for the non-negotiable standards.\n');
      process.exit(2);
    }

    process.exit(0);
  } catch {
    // If not valid hook JSON, allow through
    process.exit(0);
  }
}

function handleFileScan(): void {
  console.log('🔍 Running Playwright AI Workbench Guardrails Checker...');

  const targetDirs = ['tests', 'page-objects', 'fixtures', 'test-data', 'helpers', 'examples'].map(
    (d) => path.resolve(d)
  );
  const filesToScan = targetDirs
    .filter((dir) => fs.existsSync(dir))
    .flatMap((dir) => fs.readdirSync(dir, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.[tj]s$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !/[/\\](node_modules|test-results|playwright-report|dist)[/\\]/.test(file));

  const codeViolations = filesToScan.flatMap((file) => scanFile(file));
  const jsonViolations = checkJsonTestData();
  const allViolations = [...codeViolations, ...jsonViolations];

  if (allViolations.length > 0) {
    console.error(`\n❌ Found ${allViolations.length} guardrail violation(s):\n`);
    for (const v of allViolations) {
      console.error(`  ${v.file}:${v.line} [${v.rule}]`);
      console.error(`    ↳ ${v.snippet}\n`);
    }
    process.exit(1);
  }

  console.log('✅ All guardrail checks passed! Zero violations detected.\n');
}

async function main(): Promise<void> {
  const isHookMode =
    process.argv.includes('--hook') || (!process.stdin.isTTY && Boolean(process.env.CLAUDE_CODE));

  if (isHookMode) {
    await handleClaudeHook();
  } else {
    handleFileScan();
  }
}

// Only runs the CLI when this file is the entry point, not when an eval
// imports checkContent - realpath handles symlinked paths (e.g. macOS /tmp).
function isEntryPoint(): boolean {
  try {
    return (
      fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1] ?? '')
    );
  } catch {
    return false;
  }
}

if (isEntryPoint()) void main();
