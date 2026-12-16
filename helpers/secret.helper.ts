import type { Target, Surface } from '../types/schemas/target.schema';
import { targetFor } from './target.helper';

// Secrets stay out of everything a run writes (docs/INTENT.md §1, Login). A canary run
// showed two leaks: the trace (every typed value and request header), and the failure
// page snapshot error-context.md (the typed value of a field), which Playwright writes
// whatever the trace setting is.

// The environment variables that hold this target's secrets (never their values).
export function secretNames(target: Target): string[] {
  const auth = target.auth;
  if (auth.method === 'form') return [auth.passwordEnv];
  if (auth.method === 'apiKey') return [auth.keyEnv];
  return [];
}

// A reporter entry for a config: scrubs those values from text left by a finished test.
export async function redactReporter(surface: Surface): Promise<[string, { envNames: string[] }]> {
  const names = secretNames(await targetFor(surface));
  return ['../helpers/redact.reporter.ts', { envNames: names }];
}

// An API login puts a secret into requests (a key in a header, a password in a body), and a
// spec or fixture may log in without turning the trace off: none when the target has a login.
export function apiTrace(target: Target): 'off' | 'retain-on-failure' {
  return target.auth.method === 'none' ? 'retain-on-failure' : 'off';
}
