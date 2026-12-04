import fs from 'node:fs';
import path from 'node:path';
import { test as setup, expect } from '@fixtures';
import { SAUCEDEMO_ACCOUNTS, SAUCEDEMO_PASSWORD } from '@test-data/saucedemo-accounts.data';

const authFile = path.join('playwright', '.auth', 'user.json');

// Runs unconditionally: Sauce Labs publishes these credentials for exactly this
// purpose. Adapting this framework to a real app with private credentials means
// editing this file to read them from env vars instead, following the same shape.
setup(
  'authenticate as standard_user and save storage state',
  async ({ page, saucedemoLoginPage }, testInfo) => {
    await saucedemoLoginPage.open();
    await saucedemoLoginPage.login(SAUCEDEMO_ACCOUNTS.standard, SAUCEDEMO_PASSWORD);
    // The test timeout from the config, which is what bounded the earlier waitForURL.
    await expect(page).toHaveURL(/inventory\.html$/, { timeout: testInfo.timeout });

    fs.mkdirSync(path.dirname(authFile), { recursive: true });
    await page.context().storageState({ path: authFile });
  }
);
