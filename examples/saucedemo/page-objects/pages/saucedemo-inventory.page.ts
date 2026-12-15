import type { Page, Locator } from '@playwright/test';
import { openRoute } from '@helpers/route.helper';
import type { SortOption } from '@examples/saucedemo/types/sort-option.enum';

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
    await openRoute(this.page, '/inventory.html', this.title);
  }

  async addToCart(productSlug: string): Promise<void> {
    // locator-reason: every button is named "Add to cart"
    await this.page.getByTestId(`add-to-cart-${productSlug}`).click();
  }

  async productImageSrcs(): Promise<(string | null)[]> {
    return this.productImages.evaluateAll((images) => images.map((img) => img.getAttribute('src')));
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

  async sortBy(option: SortOption): Promise<void> {
    await this.sortDropdown.selectOption({ label: option });
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
