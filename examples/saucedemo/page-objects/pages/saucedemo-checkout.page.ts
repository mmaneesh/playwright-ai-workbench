import type { Page, Locator } from '@playwright/test';

// Covers all three checkout steps: they are one continuous, non-branching journey
// (see examples/saucedemo/saucedemo.plan.md's SC-005/SC-006), so one page object models all of it.
export class SaucedemoCheckoutPage {
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly finishButton: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly completeHeader: Locator;
  readonly errorMessage: Locator;

  constructor(readonly page: Page) {
    this.firstNameInput = page
      .getByRole('textbox', { name: 'First Name' })
      .describe('first name input');
    this.lastNameInput = page
      .getByRole('textbox', { name: 'Last Name' })
      .describe('last name input');
    this.postalCodeInput = page
      .getByRole('textbox', { name: 'Zip/Postal Code' })
      .describe('postal code input');
    this.continueButton = page
      .getByRole('button', { name: 'Continue', exact: true })
      .describe('continue button');
    this.finishButton = page.getByRole('button', { name: 'Finish' }).describe('finish button');
    // locator-reason: summary amounts have no role or label; matched by their fixed prefix
    this.subtotalLabel = page.getByText(/^Item total:/).describe('item subtotal');
    // locator-reason: summary amounts have no role or label; matched by their fixed prefix
    this.taxLabel = page.getByText(/^Tax:/).describe('order tax');
    // locator-reason: summary amounts have no role or label; matched by their fixed prefix
    this.totalLabel = page.getByText(/^Total:/).describe('order total');
    // Unnamed on purpose: the test asserts the heading's text.
    this.completeHeader = page
      .getByRole('heading', { level: 2 })
      .describe('order complete heading');
    this.errorMessage = page.getByRole('alert').describe('checkout form error message');
  }

  async fillInfo(firstName: string, lastName: string, postalCode: string): Promise<void> {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }
}
