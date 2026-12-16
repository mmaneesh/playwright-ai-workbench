import { test, expect } from '@examples/saucedemo/fixtures';

const BACKPACK_SLUG = 'sauce-labs-backpack';

// Runs in the saucedemo-chromium-authenticated project: already logged in as
// standard_user via examples/saucedemo/tests/ui/auth.setup.ts's saved storageState.
test.describe('Checkout', () => {
  test.beforeEach(async ({ saucedemoInventoryPage }) => {
    await test.step('Open the inventory page and add a product to the cart', async () => {
      await saucedemoInventoryPage.open();
      await saucedemoInventoryPage.addToCartButton(BACKPACK_SLUG).click();
    });
  });

  test(
    'SC-005 a full checkout completes and reaches the confirmation page',
    { tag: '@smoke', annotation: [{ type: 'scenario', description: 'SC-005' }] },
    async ({ saucedemoInventoryPage, saucedemoCartPage, saucedemoCheckoutPage }) => {
      await test.step('Go to cart and start checkout', async () => {
        await saucedemoInventoryPage.cartLink.click();
        await saucedemoCartPage.checkoutButton.click();
      });

      await test.step('Fill checkout info and continue', async () => {
        await saucedemoCheckoutPage.fillInfo('Test', 'User', '12345');
        await saucedemoCheckoutPage.continueButton.click();
      });

      await test.step('Verify the order total equals item price + tax, then finish', async () => {
        const parseAmount = (text: string) => Number.parseFloat(text.replace(/[^0-9.]/g, ''));
        const subtotal = parseAmount(await saucedemoCheckoutPage.subtotalLabel.innerText());
        const tax = parseAmount(await saucedemoCheckoutPage.taxLabel.innerText());
        const total = parseAmount(await saucedemoCheckoutPage.totalLabel.innerText());
        expect(total).toBeCloseTo(subtotal + tax, 2);
        await saucedemoCheckoutPage.finishButton.click();
      });

      await test.step('Verify the confirmation page', async () => {
        await expect(saucedemoCheckoutPage.completeHeader).toHaveText('Thank you for your order!');
      });
    }
  );

  test(
    'SC-006 pressing Enter on checkout step one does not cancel the order',
    { tag: '@regression', annotation: [{ type: 'defect', description: 'DEF-001' }] },
    async ({ saucedemoInventoryPage, saucedemoCartPage, saucedemoCheckoutPage, page }) => {
      await test.step('Go to cart and start checkout', async () => {
        await saucedemoInventoryPage.cartLink.click();
        await saucedemoCartPage.checkoutButton.click();
      });

      await test.step('Fill checkout info and press Enter', async () => {
        await saucedemoCheckoutPage.fillInfo('Test', 'User', '12345');
        await saucedemoCheckoutPage.postalCodeInput.press('Enter');
      });

      // Known defect DEF-001 (examples/saucedemo/saucedemo-defects.md): Enter submits "Cancel"
      // instead of "Continue". Remove this test.fail() once DEF-001 is remediated,
      // then re-verify with a clean run before moving it to Verified.
      test.fail(true, 'DEF-001: Enter on checkout step one submits Cancel, not Continue');

      await test.step('Verify checkout advanced to the overview, not back to the cart', async () => {
        await expect(page).toHaveURL(/checkout-step-two\.html/);
      });
    }
  );

  const missingFieldCases = [
    { id: 'SC-019', missing: 'First Name', fill: ['', 'User', '12345'] },
    { id: 'SC-020', missing: 'Last Name', fill: ['Test', '', '12345'] },
    { id: 'SC-021', missing: 'Postal Code', fill: ['Test', 'User', ''] },
  ] as const;

  for (const { id, missing, fill } of missingFieldCases) {
    test(
      `${id} checkout step one refuses a missing ${missing.toLowerCase()}`,
      { tag: '@regression', annotation: [{ type: 'scenario', description: id }] },
      async ({ saucedemoInventoryPage, saucedemoCartPage, saucedemoCheckoutPage, page }) => {
        await test.step('Go to cart and start checkout', async () => {
          await saucedemoInventoryPage.cartLink.click();
          await saucedemoCartPage.checkoutButton.click();
        });

        await test.step(`Fill the form without the ${missing.toLowerCase()} and continue`, async () => {
          await saucedemoCheckoutPage.fillInfo(fill[0], fill[1], fill[2]);
          await saucedemoCheckoutPage.continueButton.click();
        });

        await test.step('Verify the field error and that checkout did not advance', async () => {
          await expect(saucedemoCheckoutPage.errorMessage).toHaveText(
            `Error: ${missing} is required`
          );
          await expect(page).toHaveURL(/checkout-step-one\.html/);
        });
      }
    );
  }
});
