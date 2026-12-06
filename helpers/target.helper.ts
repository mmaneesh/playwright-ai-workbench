import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TargetSchema, type Surface, type Target } from '../types/schemas/target.schema';

// The one place that decides which target a suite runs against. It names no target:
// TARGET selects one, otherwise exactly one target file must have the needed surface.

const SPECS_DIR = fileURLToPath(new URL('../specs', import.meta.url));
const ARTICLE: Record<Surface, string> = { ui: 'a ui', api: 'an api' };

export function parseTarget(input: unknown, source: string): Target {
  const result = TargetSchema.safeParse(input);
  if (result.success) return result.data;
  const issues = result.error.issues.map(
    (issue) => `${issue.path.join('.') || '(file)'}: ${issue.message}`
  );
  throw new Error(`${source} is not a valid target file - ${issues.join('; ')}`);
}

export async function loadTargets(): Promise<Target[]> {
  const files = fs.readdirSync(SPECS_DIR).filter((name) => name.endsWith('.target.ts'));
  return Promise.all(
    files.sort().map(async (name) => {
      const module = (await import(pathToFileURL(path.join(SPECS_DIR, name)).href)) as {
        default: unknown;
      };
      const target = parseTarget(module.default, `specs/${name}`);
      if (`${target.name}.target.ts` !== name) {
        throw new Error(`specs/${name} declares name "${target.name}"; the two must match`);
      }
      return target;
    })
  );
}

export function pickTarget(targets: Target[], surface: Surface, requested?: string): Target {
  if (requested) {
    const target = targets.find((candidate) => candidate.name === requested);
    if (!target) {
      const known = targets.map((candidate) => candidate.name).join(', ') || 'none';
      throw new Error(`TARGET=${requested} has no target file (found: ${known})`);
    }
    if (!target[surface]) throw new Error(`TARGET=${requested} declares no ${surface} surface`);
    return target;
  }
  const matches = targets.filter((candidate) => candidate[surface]);
  if (matches.length === 0) throw new Error(`No target file declares ${ARTICLE[surface]} surface`);
  if (matches.length > 1) {
    const names = matches.map((candidate) => candidate.name).join(', ');
    throw new Error(`Several targets declare ${ARTICLE[surface]} surface (${names}); set TARGET`);
  }
  return matches[0];
}

// The address comes from the target file; with ENV set, from that environment's entry.
export async function baseUrlFor(surface: Surface): Promise<string> {
  const target = pickTarget(await loadTargets(), surface, process.env.TARGET);
  const env = process.env.ENV;
  const url = env ? target.environments?.[env]?.[surface] : target[surface]!.baseUrl;
  if (!url) {
    throw new Error(
      `ENV=${env} has no ${surface} address in specs/${target.name}.target.ts (environments.${env}.${surface})`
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
      `specs/${target.name}.target.ts declares auth method "${target.auth.method}", not apiKey`
    );
  }
  const { header, keyEnv } = target.auth;
  const value = env[keyEnv]?.trim();
  if (!value) {
    throw new Error(
      `${keyEnv} is empty. specs/${target.name}.target.ts sends it in the ${header} header: ` +
        `set ${keyEnv} in .env (or the ENV file, or the CI secret)`
    );
  }
  return { header, value };
}
