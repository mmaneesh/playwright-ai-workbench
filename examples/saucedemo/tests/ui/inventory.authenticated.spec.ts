import { test, expect } from '@examples/saucedemo/fixtures';
import { abortRequestsOfType } from '@helpers/route.helper';
import { SortOption } from '@examples/saucedemo/types/sort-option.enum';

// Runs already logged in via examples/saucedemo/tests/ui/auth.setup.ts's saved storageState.
test.describe('Inventory sorting', () => {
  test.beforeEach(async ({ saucedemoInventoryPage }) => {
    await saucedemoInventoryPage.open();
  });

  test(
    'SC-007 sorting by price (low to high) reorders the product list',
    { tag: '@edge', annotation: [{ type: 'scenario', description: 'SC-007' }] },
    async ({ saucedemoInventoryPage }) => {
      await test.step('Sort by Price (low to high)', async () => {
        await saucedemoInventoryPage.sortDropdown.selectOption({
          label: SortOption.PRICE_LOW_TO_HIGH,
        });
      });

      await test.step('Verify the prices are ascending', async () => {
        const priceTexts = await saucedemoInventoryPage.productPrices.allTextContents();
        expect(priceTexts.length, 'inventory must list at least one product').toBeGreaterThan(0);
        const prices = priceTexts.map((text) => Number.parseFloat(text.replace('$', '')));
        const sorted = [...prices].sort((a, b) => a - b);
        expect(prices).toEqual(sorted);
      });
    }
  );

  test(
    'SC-022 the product list still works when every product image fails to load',
    { tag: '@edge', annotation: [{ type: 'scenario', description: 'SC-022' }] },
    async ({ page, saucedemoInventoryPage }) => {
      await test.step('Fail every product image request and reload the page', async () => {
        await abortRequestsOfType(page, 'image');
        await saucedemoInventoryPage.open();
      });

      await test.step('Verify the injected failure took effect and the products are still listed', async () => {
        const images = await saucedemoInventoryPage.productImages.count();
        expect(images, 'the inventory must list product images').toBeGreaterThan(0);
        await expect
          .poll(() => saucedemoInventoryPage.brokenImageCount(), {
            message: 'every product image should have failed to load',
          })
          .toBe(images);
        await expect(saucedemoInventoryPage.productNames.first()).toBeVisible();
        await expect(saucedemoInventoryPage.productImages.first()).toHaveAttribute('alt', /\S/);
      });

      await test.step('Verify a product can still be added to the cart', async () => {
        await saucedemoInventoryPage.addToCartButton('sauce-labs-backpack').click();
        await expect(saucedemoInventoryPage.cartBadge).toHaveText('1');
      });
    }
  );
});
