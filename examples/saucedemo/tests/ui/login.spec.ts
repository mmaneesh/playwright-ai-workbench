import { test, expect } from '@examples/saucedemo/fixtures';
import { submitLoginForm } from '@helpers/login.helper';
import {
  SAUCEDEMO_ACCOUNTS,
  SAUCEDEMO_PASSWORD,
} from '@examples/saucedemo/test-data/saucedemo-accounts.data';

test.describe('Login', () => {
  test.beforeEach(async ({ saucedemoLoginPage }) => {
    await saucedemoLoginPage.open();
  });

  test(
    'SC-001 valid credentials reach the inventory page',
    { tag: '@smoke', annotation: [{ type: 'scenario', description: 'SC-001' }] },
    async ({ page, saucedemoInventoryPage }) => {
      await test.step('Log in as standard_user', async () => {
        await submitLoginForm(page, {
          username: SAUCEDEMO_ACCOUNTS.standard,
          password: SAUCEDEMO_PASSWORD,
        });
      });

      await test.step('Verify the inventory page loads', async () => {
        await expect(page).toHaveURL(/inventory\.html/);
        await expect(saucedemoInventoryPage.title).toHaveText('Products');
      });
    }
  );

  test(
    'SC-002 a locked-out user sees a clear, accessible error',
    { tag: '@regression', annotation: [{ type: 'scenario', description: 'SC-002' }] },
    async ({ page, saucedemoLoginPage }) => {
      await test.step('Log in as locked_out_user', async () => {
        await submitLoginForm(page, {
          username: SAUCEDEMO_ACCOUNTS.lockedOut,
          password: SAUCEDEMO_PASSWORD,
        });
      });

      await test.step('Verify an accessible lockout error and no navigation', async () => {
        await expect(saucedemoLoginPage.errorMessage).toContainText('locked out');
        await expect(page).not.toHaveURL(/inventory\.html/);
      });
    }
  );

  test(
    'SC-016 submitting the empty login form asks for a username',
    { tag: '@regression', annotation: [{ type: 'scenario', description: 'SC-016' }] },
    async ({ page, saucedemoLoginPage }) => {
      await test.step('Submit with both fields empty', async () => {
        await submitLoginForm(page, { username: '', password: '' });
      });

      await test.step('Verify the username error and no navigation', async () => {
        await expect(saucedemoLoginPage.errorMessage).toHaveText(/Username is required/);
        await expect(page).not.toHaveURL(/inventory\.html/);
      });
    }
  );

  test(
    'SC-017 a wrong password is refused with a clear message',
    { tag: '@regression', annotation: [{ type: 'scenario', description: 'SC-017' }] },
    async ({ page, saucedemoLoginPage }) => {
      await test.step('Log in as standard_user with a wrong password', async () => {
        await submitLoginForm(page, {
          username: SAUCEDEMO_ACCOUNTS.standard,
          password: 'not-the-password',
        });
      });

      await test.step('Verify the mismatch error and no navigation', async () => {
        await expect(saucedemoLoginPage.errorMessage).toHaveText(
          /Username and password do not match any user/
        );
        await expect(page).not.toHaveURL(/inventory\.html/);
      });
    }
  );

  test(
    'SC-018 a username with no password asks for a password',
    { tag: '@regression', annotation: [{ type: 'scenario', description: 'SC-018' }] },
    async ({ page, saucedemoLoginPage }) => {
      await test.step('Submit standard_user with an empty password', async () => {
        await submitLoginForm(page, { username: SAUCEDEMO_ACCOUNTS.standard, password: '' });
      });

      await test.step('Verify the password error and no navigation', async () => {
        await expect(saucedemoLoginPage.errorMessage).toHaveText(/Password is required/);
        await expect(page).not.toHaveURL(/inventory\.html/);
      });
    }
  );
});
