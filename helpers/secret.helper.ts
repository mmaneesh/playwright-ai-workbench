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

// An API login puts a secret into requests (a key in a header, a password in a body), and a
// spec or fixture may log in without calling secretSafe: no trace when the target has a login.
export function traceFor(target: Target): 'off' | 'retain-on-failure' {
  return target.auth.method === 'none' ? 'retain-on-failure' : 'off';
}

export async function apiTrace(): Promise<'off' | 'retain-on-failure'> {
  return traceFor(await secretTarget('api'));
}

// For a spec that signs in with credentials from the environment: no trace in that file,
// whatever the target declares (a hand-written login may sit on an auth "none" target).
// The `setup` project is switched off in the UI config.
export function secretSafe(test: Pick<TestType<object, object>, 'use'>, target: Target): void {
  void target; // every spec passes it; the answer no longer depends on it
  test.use({ trace: 'off' });
}
