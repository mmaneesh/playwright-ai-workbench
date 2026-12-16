import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test as setup, expect } from '@examples/saucedemo/fixtures';
import { signIn } from '@helpers/login.helper';
import { sessionFileFor } from '@helpers/session.helper';
import { targetFor } from '@helpers/target.helper';
import {
  SAUCEDEMO_ACCOUNTS,
  SAUCEDEMO_PASSWORD,
} from '@examples/saucedemo/test-data/saucedemo-accounts.data';

// Runs unconditionally: Sauce Labs publishes these credentials for exactly this
// purpose. For private credentials, pass credentialsFromEnv(auth) to signIn instead.
setup('authenticate as standard_user and save storage state', async ({ page }, testInfo) => {
  const { auth } = await targetFor('ui');
  assert(auth.method === 'form', 'this setup signs in by form');
  await signIn(page, auth, {
    username: SAUCEDEMO_ACCOUNTS.standard,
    password: SAUCEDEMO_PASSWORD,
  });
  // The test timeout from the config, which is what bounded the earlier waitForURL.
  await expect(page).toHaveURL(/inventory\.html$/, { timeout: testInfo.timeout });

  const authFile = await sessionFileFor();
  fs.mkdirSync(path.dirname(authFile), { recursive: true });
  await page.context().storageState({ path: authFile });
});
