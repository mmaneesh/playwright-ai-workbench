import { test, expect } from '@fixtures';
import { targetFor } from '@helpers/target.helper';
import { openKeyPage } from '@helpers/baseline.helper';

const target = await targetFor('ui');
// May sign in: a trace would record every typed value.
test.use({ trace: 'off' });

test.describe('Baseline first visit', { tag: ['@visual', '@baseline'] }, () => {
  for (const keyPage of target.ui.keyPages) {
    const slug = keyPage.path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';

    test(`first visit to ${keyPage.path} matches its baseline`, async ({ page }) => {
      await test.step('Open the key page', async () => {
        await openKeyPage(page, target, keyPage);
      });

      await test.step('Compare against the baseline screenshot', async () => {
        // Per platform: linux baselines are committed, local ones are ignored.
        // Tighter than the config: these are recorded and compared on the same platform.
        await expect(page).toHaveScreenshot(
          ['baseline', target.name, process.platform, `${slug}.png`],
          { maxDiffPixelRatio: 0.002 }
        );
      });
    });
  }
});
