import { test, expect } from '@examples/saucedemo/fixtures';
import { submitLoginForm } from '@helpers/login.helper';
import {
  SAUCEDEMO_ACCOUNTS,
  SAUCEDEMO_PASSWORD,
} from '@examples/saucedemo/test-data/saucedemo-accounts.data';

test.describe('Inventory page visual baseline', { tag: '@visual' }, () => {
  test.beforeEach(async ({ page, saucedemoLoginPage, saucedemoInventoryPage }) => {
    await saucedemoLoginPage.open();
    await submitLoginForm(page, {
      username: SAUCEDEMO_ACCOUNTS.standard,
      password: SAUCEDEMO_PASSWORD,
    });
    await saucedemoInventoryPage.title.waitFor();
  });

  test(
    'SC-012 the product grid matches its visual baseline',
    { annotation: [{ type: 'scenario', description: 'SC-012' }] },
    async ({ page }) => {
      await test.step('Compare against the baseline screenshot', async () => {
        await expect(page).toHaveScreenshot('inventory-page.png');
      });
    }
  );
});
