import type { TestType } from '@playwright/test';
import type { Target, Surface } from '../types/schemas/target.schema';
import { loadTargets, pickTarget } from './target.helper';

// Secrets stay out of everything a run writes (docs/INTENT.md §1, Login). A canary run
// showed two leaks: the trace (every typed value and request header), and the failure
// page snapshot error-context.md (the typed value of a field), which Playwright writes
// whatever the trace setting is.

export async function secretTarget(surface: Surface): Promise<Target> {
  return pickTarget(await loadTargets(), surface, process.env.TARGET);
}

// The environment variables that hold this target's secrets (never their values).
export function secretNames(target: Target): string[] {
  const auth = target.auth;
  if (auth.method === 'form') return [auth.passwordEnv];
  if (auth.method === 'apiKey') return [auth.keyEnv];
  return [];
}

// A reporter entry for a config: scrubs those values from text left by a finished test.
export async function redactReporter(surface: Surface): Promise<[string, { envNames: string[] }]> {
  const names = secretNames(await secretTarget(surface));
  return ['../helpers/redact.reporter.ts', { envNames: names }];
}

// API tests send the key in a header on every call, so the whole suite records no trace.
export async function apiTrace(): Promise<'off' | 'retain-on-failure'> {
  const target = await secretTarget('api');
  return target.auth.method === 'apiKey' ? 'off' : 'retain-on-failure';
}

// For a spec that signs in with credentials from the environment: no trace in that file
// when the target has a login. The `setup` project is switched off in the UI config.
export function secretSafe(test: Pick<TestType<object, object>, 'use'>, target: Target): void {
  if (target.auth.method === 'form') test.use({ trace: 'off' });
}
