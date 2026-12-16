import { test, expect } from '@examples/saucedemo/fixtures';
import { submitLoginForm } from '@helpers/login.helper';
import {
  SAUCEDEMO_ACCOUNTS,
  SAUCEDEMO_PASSWORD,
} from '@examples/saucedemo/test-data/saucedemo-accounts.data';

test.describe('Cart page visual baseline', { tag: '@visual' }, () => {
  test.beforeEach(
    async ({ page, saucedemoLoginPage, saucedemoInventoryPage, saucedemoCartPage }) => {
      await saucedemoLoginPage.open();
      await submitLoginForm(page, {
        username: SAUCEDEMO_ACCOUNTS.standard,
        password: SAUCEDEMO_PASSWORD,
      });
      await saucedemoInventoryPage.addToCartButton('sauce-labs-backpack').click();
      await saucedemoInventoryPage.addToCartButton('sauce-labs-bike-light').click();
      await saucedemoInventoryPage.cartLink.click();
      await saucedemoCartPage.title.waitFor();
    }
  );

  test(
    'SC-013 the cart with two items matches its visual baseline',
    { annotation: [{ type: 'scenario', description: 'SC-013' }] },
    async ({ page }) => {
      await test.step('Compare against the baseline screenshot', async () => {
        await expect(page).toHaveScreenshot('cart-page.png');
      });
    }
  );
});
