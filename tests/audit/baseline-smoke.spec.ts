import { test, expect } from '@fixtures';
import { secretSafe } from '@helpers/secret.helper';
import { baselineTarget, openKeyPage, statusProblem } from '@helpers/baseline.helper';

const target = await baselineTarget();
secretSafe(test, target);

test.describe('Baseline smoke', { tag: '@baseline' }, () => {
  test('every key page loads without errors', async ({ page }) => {
    test.setTimeout(target.ui.keyPages.length * 15_000);
    const errors: string[] = [];
    page.on('pageerror', (error) =>
      errors.push(`${new URL(page.url()).pathname}: ${error.message}`)
    );

    for (const keyPage of target.ui.keyPages) {
      await test.step(`Load ${keyPage.path}`, async () => {
        const response = await openKeyPage(page, target, keyPage);
        expect.soft(statusProblem(response, keyPage), `${keyPage.path} status`).toBe('');
        expect
          .soft(new URL(page.url()).pathname, `${keyPage.path} was not redirected`)
          .toBe(new URL(keyPage.path, page.url()).pathname);
      });
    }

    expect(errors, 'uncaught page errors').toEqual([]);
  });
});
