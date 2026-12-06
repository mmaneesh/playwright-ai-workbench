import type { Page, Locator } from '@playwright/test';
import { submitLoginForm } from '@helpers/login.helper';
import { openRoute } from '@helpers/route.helper';

export class SaucedemoLoginPage {
  readonly usernameInput: Locator;
  readonly errorMessage: Locator;

  constructor(readonly page: Page) {
    this.usernameInput = page.getByRole('textbox', { name: 'Username' }).describe('username input');
    this.errorMessage = page.getByRole('alert').describe('login error message');
  }

  async open(): Promise<void> {
    await openRoute(this.page, '/', this.usernameInput);
  }

  async login(username: string, password: string): Promise<void> {
    await submitLoginForm(this.page, { username, password });
  }
}
