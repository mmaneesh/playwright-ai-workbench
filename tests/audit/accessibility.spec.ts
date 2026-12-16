import { test, expect } from '@fixtures';
import { targetFor } from '@helpers/target.helper';
import AxeBuilder from '@axe-core/playwright';
import {
  knownDefectNodes,
  openKeyPage,
  splitKnown,
  type Finding,
  type KnownNode,
} from '@helpers/baseline.helper';

const target = await targetFor('ui');
// May sign in: a trace would record every typed value.
test.use({ trace: 'off' });

/**
 * WCAG 2.1 Level A and AA accessibility audit.
 * - Standards: axe-core rules tagged wcag2a, wcag2aa, wcag21a, wcag21aa, plus target-size (WCAG 2.2).
 * - Asserted: only critical and serious impact violations; minor and moderate are not.
 * - Those tags include axe's label, select-name, html-has-lang and image-alt rules.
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

      console.log(
        `Pages scanned: ${target.ui.keyPages.map((keyPage) => keyPage.path).join(', ')}. ` +
          'Other pages were not audited.'
      );

      for (const defect of known) {
        console.log(`Known, not failing: ${defect.rule} (${defect.reason}; ${defect.recordedOn})`);
      }
      // For the CI log and the report: every element behind an accepted rule.
      const lines = knownNodes.map((node) => node.line).join('\n') || 'none';
      console.log(`Known-defect nodes:\n${lines}`);
      await testInfo.attach('known-defect-nodes', { body: lines, contentType: 'text/plain' });
      const { fresh, stale, changed } = splitKnown(found, knownNodes, known);
      console.log('New accessibility findings:');
      console.table(fresh);
      // Counts, not arrays: the message is the readable list, without a raw object dump.
      const [freshCount, changedCount, staleCount] = [fresh.length, changed.length, stale.length];
      expect.soft(freshCount, 'new critical or serious violations (table in the output)').toBe(0);
      expect
        .soft(
          changedCount,
          [
            'knownDefects selectors that no longer match',
            ...changed.map((c) => `${c.rule}: ${c.message}`),
          ].join('\n- ')
        )
        .toBe(0);
      expect(
        staleCount,
        [
          'knownDefects entries no longer found: remove them',
          ...stale.map((d) => `${d.rule} (${d.reason}; ${d.recordedOn})`),
        ].join('\n- ')
      ).toBe(0);
    }
  );
});
