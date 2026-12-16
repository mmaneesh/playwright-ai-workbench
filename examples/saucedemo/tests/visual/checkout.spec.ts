import { test, expect } from '@examples/saucedemo/fixtures';
import { submitLoginForm } from '@helpers/login.helper';
import {
  SAUCEDEMO_ACCOUNTS,
  SAUCEDEMO_PASSWORD,
} from '@examples/saucedemo/test-data/saucedemo-accounts.data';

test.describe('Checkout visual baseline', { tag: '@visual' }, () => {
  test.beforeEach(
    async ({
      page,
      saucedemoLoginPage,
      saucedemoInventoryPage,
      saucedemoCartPage,
      saucedemoCheckoutPage,
    }) => {
      await saucedemoLoginPage.open();
      await submitLoginForm(page, {
        username: SAUCEDEMO_ACCOUNTS.standard,
        password: SAUCEDEMO_PASSWORD,
      });
      await saucedemoInventoryPage.addToCartButton('sauce-labs-backpack').click();
      await saucedemoInventoryPage.cartLink.click();
      await saucedemoCartPage.checkoutButton.click();
      await saucedemoCheckoutPage.firstNameInput.waitFor();
    }
  );

  test(
    'SC-014 the checkout information step matches its visual baseline',
    { annotation: [{ type: 'scenario', description: 'SC-014' }] },
    async ({ page }) => {
      await test.step('Compare against the baseline screenshot', async () => {
        await expect(page).toHaveScreenshot('checkout-info-step.png');
      });
    }
  );

  test(
    'SC-015 the checkout overview step matches its visual baseline',
    { annotation: [{ type: 'scenario', description: 'SC-015' }] },
    async ({ page, saucedemoCheckoutPage }) => {
      await test.step('Advance to the overview step', async () => {
        await saucedemoCheckoutPage.fillInfo('Jane', 'Doe', '12345');
        await saucedemoCheckoutPage.continueButton.click();
        await saucedemoCheckoutPage.totalLabel.waitFor();
      });

      await test.step('Compare against the baseline screenshot', async () => {
        await expect(page).toHaveScreenshot('checkout-overview-step.png');
      });
    }
  );
});
