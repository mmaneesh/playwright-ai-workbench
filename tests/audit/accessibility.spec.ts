import { test, expect } from '@fixtures';
import { secretSafe } from '@helpers/secret.helper';
import AxeBuilder from '@axe-core/playwright';
import {
  baselineTarget,
  knownDefectNodes,
  openKeyPage,
  reportKnownNodes,
  splitKnown,
  type Finding,
  type KnownNode,
} from '@helpers/baseline.helper';

const target = await baselineTarget();
secretSafe(test, target);

/**
 * WCAG 2.1 Level A and AA accessibility audit.
 * - Standards: axe-core rules tagged wcag2a, wcag2aa, wcag21a, wcag21aa, plus target-size (WCAG 2.2).
 * - Asserted: only critical and serious impact violations; minor and moderate are not.
 * - Also checks that form inputs have accessible names (1.3.1, 4.1.2) and that <html> has lang (3.1.1).
 */

test.describe('Universal Accessibility Audit (WCAG 2.1 AA)', { tag: '@audit' }, () => {
  test(
    'key pages satisfy WCAG 2.1 AA accessibility standards',
    { tag: '@baseline' },
    async ({ page }, testInfo) => {
      test.setTimeout(target.ui.keyPages.length * 15_000);
      const knownNodes: KnownNode[] = [];
      const known = target.knownDefects ?? [];
      const found: Finding[] = [];
      console.log(
        'Accessibility scope: WCAG 2.0/2.1 A and AA rules plus target-size (2.2); ' +
          'critical and serious impact only.'
      );

      for (const keyPage of target.ui.keyPages) {
        await test.step(`Scan ${keyPage.path}`, async () => {
          await openKeyPage(page, target, keyPage);
          // options() first: withTags() adds to it, and the reverse order drops the tags.
          const results = await new AxeBuilder({ page })
            .options({ rules: { 'target-size': { enabled: true } } })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();
          knownNodes.push(...knownDefectNodes(keyPage.path, results, known));
          found.push(
            ...results.violations
              .filter((v) => v.impact === 'critical' || v.impact === 'serious')
              .map((v) => ({
                page: keyPage.path,
                rule: v.id,
                impact: String(v.impact),
                nodes: v.nodes.length,
              }))
          );
        });
      }

      for (const defect of known) {
        console.log(`Known, not failing: ${defect.rule} (${defect.reason}; ${defect.recordedOn})`);
      }
      await reportKnownNodes(
        testInfo,
        knownNodes.map((node) => node.line),
        known
      );
      const { fresh, stale, changed } = splitKnown(found, knownNodes, known);
      expect.soft(fresh, 'new critical or serious violations').toEqual([]);
      expect.soft(changed, 'knownDefects selectors that no longer match').toEqual([]);
      expect(stale, 'knownDefects entries no longer found: remove them').toEqual([]);
    }
  );

  test('form inputs and interactive controls provide accessible names and labels (WCAG 1.3.1, 4.1.2)', async ({
    page,
  }) => {
    await test.step('Navigate to target application root', async () => {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
    });

    await test.step('Verify interactive inputs have accessible programmatic names', async () => {
      const unlabelledInputs = await page.evaluate(() => {
        const inputs = Array.from(
          document.querySelectorAll('input:not([type="hidden"]), select, textarea')
        );
        return inputs
          .filter((el) => {
            const hasAriaLabel = Boolean(el.getAttribute('aria-label'));
            const hasAriaLabelledby = Boolean(el.getAttribute('aria-labelledby'));
            const hasTitle = Boolean(el.getAttribute('title'));
            const hasPlaceholder = Boolean(el.getAttribute('placeholder'));
            const id = el.id;
            const hasAssociatedLabel = id
              ? Boolean(document.querySelector(`label[for="${id}"]`))
              : false;
            const hasParentLabel = Boolean(el.closest('label'));
            // input[type=submit|button|reset] gets its accessible name from `value`
            // per the HTML accessibility spec - a label/aria-label is not required.
            const getsNameFromValue =
              el instanceof HTMLInputElement &&
              ['submit', 'button', 'reset'].includes(el.type) &&
              Boolean(el.value);

            return !(
              hasAriaLabel ||
              hasAriaLabelledby ||
              hasTitle ||
              hasAssociatedLabel ||
              hasParentLabel ||
              hasPlaceholder ||
              getsNameFromValue
            );
          })
          .map((el) => el.outerHTML.slice(0, 100));
      });

      expect(
        unlabelledInputs,
        `Found form inputs without accessible labels or names: ${unlabelledInputs.join('; ')}`
      ).toEqual([]);
    });
  });

  test('document declares valid primary language attribute (WCAG 3.1.1)', async ({ page }) => {
    await test.step('Navigate to target application root', async () => {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
    });

    await test.step('Verify root html element specifies lang attribute', async () => {
      // locator-reason: the lang attribute lives on the root element, which has no role or label
      await expect(
        page.locator('html'),
        'The <html> root element must define a non-empty lang attribute'
      ).toHaveAttribute('lang', /.+/);
    });
  });
});
