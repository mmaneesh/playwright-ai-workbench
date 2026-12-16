import type { Page, Locator } from '@playwright/test';

export class SaucedemoLoginPage {
  readonly usernameInput: Locator;
  readonly errorMessage: Locator;

  constructor(readonly page: Page) {
    this.usernameInput = page.getByRole('textbox', { name: 'Username' }).describe('username input');
    this.errorMessage = page.getByRole('alert').describe('login error message');
  }

  async open(): Promise<void> {
    await this.page.goto('/');
    await this.usernameInput.waitFor();
  }
}
