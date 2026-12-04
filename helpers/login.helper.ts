import { errors, test, type Page } from '@playwright/test';
import type { Target } from '../types/schemas/target.schema';

// The one form login: page objects, the setup project and the baseline all use it.

export type FormAuth = Extract<Target['auth'], { method: 'form' }>;
export type Credentials = { username: string; password: string };

const DEFAULT_LABELS = { username: 'Username', password: 'Password', submit: 'Login' };

export async function submitLoginForm(
  page: Page,
  credentials: Credentials,
  labels = DEFAULT_LABELS
): Promise<void> {
  await page
    .getByRole('textbox', { name: labels.username })
    .describe('username input')
    .fill(credentials.username);
  await page
    .getByRole('textbox', { name: labels.password })
    .describe('password input')
    .fill(credentials.password);
  await page.getByRole('button', { name: labels.submit }).describe('login button').click();
}

export function formAuth(target: Target): FormAuth {
  if (target.auth.method !== 'form') {
    throw new Error(
      `${target.name} needs a login but declares auth method "${target.auth.method}"`
    );
  }
  return target.auth;
}

export function credentialsFromEnv(auth: FormAuth): Credentials {
  const username = process.env[auth.usernameEnv];
  const password = process.env[auth.passwordEnv];
  if (!username || !password) {
    const missing = [!username && auth.usernameEnv, !password && auth.passwordEnv].filter(Boolean);
    throw new Error(`Login needs ${missing.join(' and ')} to be set (named by the target file)`);
  }
  return { username, password };
}

// Never below the 30 s test timeout the configs set.
const SIGN_IN_TIMEOUT_MS = 30_000;

// Signed in means the login form is gone.
export async function signIn(page: Page, auth: FormAuth, credentials: Credentials): Promise<void> {
  const labels = auth.labels ?? DEFAULT_LABELS;
  // Extend the running test, so a failed login reports its own message, not a test timeout.
  test.setTimeout(test.info().timeout + SIGN_IN_TIMEOUT_MS);
  await page.goto(auth.loginPath);
  await submitLoginForm(page, credentials, labels);
  try {
    await page
      .getByRole('textbox', { name: labels.password })
      .waitFor({ state: 'hidden', timeout: SIGN_IN_TIMEOUT_MS });
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error;
    throw new Error(
      `Login failed: the form at ${auth.loginPath} was still showing after ` +
        `${SIGN_IN_TIMEOUT_MS / 1000}s. Check the values of ${auth.usernameEnv} and ` +
        `${auth.passwordEnv}, and auth.labels in the target file.`,
      { cause: error }
    );
  }
}
