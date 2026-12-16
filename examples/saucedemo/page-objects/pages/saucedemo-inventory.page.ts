import type { Page, Locator } from '@playwright/test';

export class SaucedemoInventoryPage {
  readonly title: Locator;
  readonly sortDropdown: Locator;
  readonly cartBadge: Locator;
  readonly cartLink: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly productImages: Locator;

  constructor(readonly page: Page) {
    // locator-reason: no role; its text is asserted, so locating by text would prove nothing
    this.title = page.getByTestId('title').describe('inventory page title');
    this.sortDropdown = page
      .getByRole('combobox', { name: 'Sort products' })
      .describe('product sort dropdown');
    // locator-reason: no role, and its text is asserted
    this.cartBadge = page.getByTestId('shopping-cart-badge').describe('cart item count badge');
    this.cartLink = page.getByRole('button', { name: /^Cart,/ }).describe('cart link');
    // locator-reason: no role or label sets product names apart
    this.productNames = page.getByTestId('inventory-item-name').describe('product names');
    // locator-reason: no role, and the price text is asserted
    this.productPrices = page.getByTestId('inventory-item-price').describe('product prices');
    this.productImages = page.getByRole('main').getByRole('img').describe('product images');
  }

  async open(): Promise<void> {
    await this.page.goto('/inventory.html');
    await this.title.waitFor();
  }

  addToCartButton(productSlug: string): Locator {
    // locator-reason: every button is named "Add to cart"
    return this.page.getByTestId(`add-to-cart-${productSlug}`).describe('add to cart button');
  }

  // Product images the browser has finished with and could not draw: `complete` is true
  // only once the load has ended, so an image still loading is not counted.
  async brokenImageCount(): Promise<number> {
    return this.productImages.evaluateAll(
      (images) =>
        images.filter(
          (img) =>
            (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth === 0
        ).length
    );
  }
}
