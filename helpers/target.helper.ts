import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TargetSchema, type Surface, type Target } from '../types/schemas/target.schema';

// The one place that decides which target a suite runs against. It names no target:
// TARGET selects one, otherwise exactly one target file must have the needed surface.

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SPECS_DIR = path.join(ROOT, 'specs');
export const EXAMPLES_DIR = path.join(ROOT, 'examples');
const ARTICLE: Record<Surface, string> = { ui: 'a ui', api: 'an api' };

export function parseTarget(input: unknown, source: string): Target {
  const result = TargetSchema.safeParse(input);
  if (result.success) return result.data;
  const issues = result.error.issues.map(
    (issue) => `${issue.path.join('.') || '(file)'}: ${issue.message}`
  );
  throw new Error(`${source} is not a valid target file - ${issues.join('; ')}`);
}

// The example apps are self-contained folders (examples/<app>/<app>.target.ts). A normal
// run never reads them; EXAMPLE=<app> switches the whole run to that one example.
export function exampleNames(): string[] {
  if (!fs.existsSync(EXAMPLES_DIR)) return [];
  return fs
    .readdirSync(EXAMPLES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

async function loadTargetsIn(dir: string, label: string): Promise<Target[]> {
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((name) => name.endsWith('.target.ts'));
  return Promise.all(
    files.sort().map(async (name) => {
      const module = (await import(pathToFileURL(path.join(dir, name)).href)) as {
        default: unknown;
      };
      const target = parseTarget(module.default, `${label}/${name}`);
      if (`${target.name}.target.ts` !== name) {
        throw new Error(`${label}/${name} declares name "${target.name}"; the two must match`);
      }
      return target;
    })
  );
}

// With EXAMPLE set: that example's target only. Otherwise: the user's own specs/ only.
export async function loadTargets(): Promise<Target[]> {
  const example = process.env.EXAMPLE;
  if (example) return loadTargetsIn(path.join(EXAMPLES_DIR, example), `examples/${example}`);
  return loadTargetsIn(SPECS_DIR, 'specs');
}

// Every example's target, for the checks that must see them all.
export async function loadExampleTargets(): Promise<Target[]> {
  const found = await Promise.all(
    exampleNames().map((name) => loadTargetsIn(path.join(EXAMPLES_DIR, name), `examples/${name}`))
  );
  return found.flat();
}

export function pickTarget(targets: Target[], surface: Surface, requested?: string): Target {
  if (requested) {
    const target = targets.find((candidate) => candidate.name === requested);
    if (!target) {
      const known = targets.map((candidate) => candidate.name).join(', ') || 'none';
      const hint = exampleNames().includes(requested)
        ? `; ${requested} is an example: run it with EXAMPLE=${requested} (npm run example -- ${requested})`
        : '';
      throw new Error(`TARGET=${requested} has no target file (found: ${known})${hint}`);
    }
    if (!target[surface]) throw new Error(`TARGET=${requested} declares no ${surface} surface`);
    return target;
  }
  const matches = targets.filter((candidate) => candidate[surface]);
  if (matches.length === 0) {
    throw new Error(
      `No target file declares ${ARTICLE[surface]} surface: there is no own target in specs/ yet ` +
        `(add one as specs/TEMPLATE.md describes), or run an example: npm run example -- <name> ` +
        `(found: ${exampleNames().join(', ') || 'none'})`
    );
  }
  if (matches.length > 1) {
    const names = matches.map((candidate) => candidate.name).join(', ');
    throw new Error(`Several targets declare ${ARTICLE[surface]} surface (${names}); set TARGET`);
  }
  return matches[0];
}

// Where a target file lives, for messages.
export function targetFile(target: Target): string {
  const example = process.env.EXAMPLE;
  return example
    ? `examples/${example}/${target.name}.target.ts`
    : `specs/${target.name}.target.ts`;
}

// The address comes from the target file; with ENV set, from that environment's entry.
export async function baseUrlFor(surface: Surface): Promise<string> {
  const target = pickTarget(await loadTargets(), surface, process.env.TARGET);
  const env = process.env.ENV;
  const url = env ? target.environments?.[env]?.[surface] : target[surface]!.baseUrl;
  if (!url) {
    throw new Error(
      `ENV=${env} has no ${surface} address in ${targetFile(target)} (environments.${env}.${surface})`
    );
  }
  // Workers reload the config; say it once, from the main process.
  if (process.env.TEST_WORKER_INDEX === undefined) {
    console.log(`Target for ${surface}: ${target.name} (${url})`);
  }
  return url;
}

// The test-id attribute is a fact about the app, so it comes from the target file.
export async function testIdAttributeFor(surface: 'ui'): Promise<string> {
  const target = pickTarget(await loadTargets(), surface, process.env.TARGET);
  return target[surface]!.testIdAttribute ?? 'data-testid';
}

// The API key travels in the header the target file names; its value comes from the
// environment variable the target file names. There is no built-in fallback value.
export async function apiKeyFor(): Promise<{ header: string; value: string }> {
  const target = pickTarget(await loadTargets(), 'api', process.env.TARGET);
  return apiKeyOf(target, process.env);
}

export function apiKeyOf(
  target: Target,
  env: Record<string, string | undefined>
): { header: string; value: string } {
  if (target.auth.method !== 'apiKey') {
    throw new Error(
      `${targetFile(target)} declares auth method "${target.auth.method}", not apiKey`
    );
  }
  const { header, keyEnv } = target.auth;
  const value = env[keyEnv]?.trim();
  if (!value) {
    throw new Error(
      `${keyEnv} is empty. ${targetFile(target)} sends it in the ${header} header: ` +
        `set ${keyEnv} in .env (or the ENV file, or the CI secret)`
    );
  }
  return { header, value };
}
