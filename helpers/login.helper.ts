import { expect, test, type Page } from '@playwright/test';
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
  await expect(
    page.getByRole('textbox', { name: labels.password }),
    `Login failed: the form at ${auth.loginPath} was still showing. Check the values of ` +
      `${auth.usernameEnv} and ${auth.passwordEnv}, and auth.labels in the target file.`
  ).toBeHidden({ timeout: SIGN_IN_TIMEOUT_MS });
}
