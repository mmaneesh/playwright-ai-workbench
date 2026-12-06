import { test, expect } from '@fixtures';
import { secretSafe } from '@helpers/secret.helper';
import { baselineTarget, openKeyPage } from '@helpers/baseline.helper';

const target = await baselineTarget();
secretSafe(test, target);

/**
 * ============================================================================
 * CORE WEB VITALS & PERFORMANCE AUDIT SPECIFICATION
 * ============================================================================
 * This audit measures user-centric web performance based on Google's Core
 * Web Vitals metrics and standard browser Performance API specifications.
 *
 * ----------------------------------------------------------------------------
 * 1. LARGEST CONTENTFUL PAINT (LCP) - Loading Performance
 * Measures render time of the largest image or text block visible in the viewport.
 * - Good: <= 2500ms
 * - Needs Improvement: 2500ms - 4000ms
 * - Poor: > 4000ms
 *
 * 2. CUMULATIVE LAYOUT SHIFT (CLS) - Visual Stability
 * Measures sum total of all unexpected layout shift scores occurring during load.
 * - Good: <= 0.1
 * - Needs Improvement: 0.1 - 0.25
 * - Poor: > 0.25
 *
 * 3. FIRST CONTENTFUL PAINT (FCP) - Initial Visual Feedback
 * Measures time from navigation start until browser renders first DOM text/image.
 * - Good: <= 1800ms
 * - Needs Improvement: 1800ms - 3000ms
 * - Poor: > 3000ms
 *
 * 4. TIME TO FIRST BYTE (TTFB) - Server Response Latency
 * Measures time from request initiation until the first response byte arrives.
 * - Good: <= 800ms
 * - Needs Improvement: 800ms - 1800ms
 * - Poor: > 1800ms
 * ============================================================================
 */

test.describe('Universal Core Web Vitals Audit', { tag: '@audit' }, () => {
  test(
    'key pages satisfy Core Web Vitals performance budgets',
    { tag: '@baseline' },
    async ({ page }) => {
      test.setTimeout(target.ui.keyPages.length * 15_000);

      for (const keyPage of target.ui.keyPages) {
        await test.step(`Measure ${keyPage.path}`, async () => {
          await openKeyPage(page, target, keyPage);
          const webVitals = await page.evaluate(async () => {
            let fcpValue = Number.POSITIVE_INFINITY;
            let lcpValue = Number.POSITIVE_INFINITY;
            let clsValue = Number.POSITIVE_INFINITY;

            try {
              const fcpPromise = new Promise<number>((resolve) => {
                let fcp = Number.POSITIVE_INFINITY;
                const observer = new PerformanceObserver((entryList) => {
                  const entry = entryList.getEntriesByName('first-contentful-paint')[0];
                  if (entry) fcp = entry.startTime;
                });
                observer.observe({ type: 'paint', buffered: true });

                setTimeout(() => {
                  observer.disconnect();
                  resolve(Math.round(fcp));
                }, 2000);
              });

              const lcpPromise = new Promise<number>((resolve) => {
                let maxLcp = 0;
                const observer = new PerformanceObserver((entryList) => {
                  for (const entry of entryList.getEntries()) {
                    maxLcp = Math.max(maxLcp, entry.startTime);
                  }
                });
                observer.observe({ type: 'largest-contentful-paint', buffered: true });

                // LCP finalizes on user input or page hide; absent either, settle for a
                // fixed window so later, larger paints are captured instead of the first frame.
                setTimeout(() => {
                  observer.disconnect();
                  // No entry means LCP was not measured, which must fail the budget, not read as 0.
                  resolve(maxLcp > 0 ? Math.round(maxLcp) : Number.POSITIVE_INFINITY);
                }, 2000);
              });

              const clsPromise = new Promise<number>((resolve) => {
                const type = 'layout-shift';
                // No support is "not measured", never 0.
                if (!PerformanceObserver.supportedEntryTypes.includes(type)) {
                  return resolve(Number.POSITIVE_INFINITY);
                }
                let shiftScore = 0;
                let canaryAt = Number.POSITIVE_INFINITY;
                let observerSawCanary = false;
                const observer = new PerformanceObserver((entryList) => {
                  for (const entry of entryList.getEntries()) {
                    if (entry.startTime >= canaryAt) {
                      observerSawCanary = true;
                      continue;
                    }
                    // Ignore shifts that occurred shortly after user input
                    const shift = entry as PerformanceEntry & {
                      hadRecentInput?: boolean;
                      value?: number;
                    };
                    if (!shift.hadRecentInput && typeof shift.value === 'number') {
                      shiftScore += shift.value;
                    }
                  }
                });
                observer.observe({ type, buffered: true });

                // A real 0 and a dead observer look alike, so after the window, shift a box
                // of our own: only an attached observer reports it. It is not scored.
                setTimeout(() => {
                  const canary = document.createElement('div');
                  canary.textContent = 'cls canary';
                  canary.style.cssText =
                    'position:fixed;left:0;top:0;width:50vw;height:50vh;background:#000';
                  document.body.appendChild(canary);
                  requestAnimationFrame(() =>
                    requestAnimationFrame(() => {
                      canaryAt = performance.now();
                      canary.style.top = '25vh';
                    })
                  );
                  setTimeout(() => {
                    observer.disconnect();
                    canary.remove();
                    resolve(
                      observerSawCanary
                        ? Math.round(shiftScore * 1000) / 1000
                        : Number.POSITIVE_INFINITY
                    );
                  }, 500);
                }, 2000);
              });

              fcpValue = await fcpPromise;
              lcpValue = await lcpPromise;
              clsValue = await clsPromise;
            } catch {
              // If browser does not support specific observer, fallback gracefully
            }

            return { fcp: fcpValue, lcp: lcpValue, cls: clsValue };
          });

          expect
            .soft(webVitals.fcp, `${keyPage.path}: FCP must be under 4000ms`)
            .toBeLessThan(4000);
          expect
            .soft(
              webVitals.lcp,
              `${keyPage.path}: LCP must be measured and under 6000ms (Infinity = not measured)`
            )
            .toBeLessThan(6000);
          expect
            .soft(
              webVitals.cls,
              `${keyPage.path}: CLS must be measured and <= 0.25 (Infinity = not measured)`
            )
            .toBeLessThanOrEqual(0.25);
        });
      }
    }
  );
});
