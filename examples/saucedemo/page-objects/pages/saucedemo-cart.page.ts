import type { Page, Locator } from '@playwright/test';

export class SaucedemoCartPage {
  readonly title: Locator;
  readonly cartItems: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(readonly page: Page) {
    // locator-reason: the page title has no role or label
    this.title = page.getByText('Your Cart', { exact: true }).describe('cart page title');
    // locator-reason: cart rows have no role, label or fixed text
    this.cartItems = page.getByTestId('inventory-item').describe('cart line items');
    this.checkoutButton = page
      .getByRole('button', { name: 'Checkout', exact: true })
      .describe('checkout button');
    this.continueShoppingButton = page
      .getByRole('button', { name: 'Continue Shopping' })
      .describe('continue shopping button');
  }

  async open(): Promise<void> {
    await this.page.goto('/cart.html');
    await this.title.waitFor();
  }

  removeButton(productSlug: string): Locator {
    // locator-reason: every button is named "Remove"
    return this.page.getByTestId(`remove-${productSlug}`).describe('remove from cart button');
  }
}
