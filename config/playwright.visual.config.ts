import '../helpers/env.helper';
import { defineConfig, devices } from '@playwright/test';
import { testDirFor, snapshotDirFor } from '../helpers/suite.helper';
import { redactReporter } from '../helpers/secret.helper';
import { baseUrlFor, targetFor } from '../helpers/target.helper';

// The baseline uses Chromium only, at all three viewports.
const engine = process.env.BASELINE_RUN ? { browserName: 'chromium' as const } : {};

const redact = await redactReporter('ui');

export default defineConfig({
  testDir: testDirFor('visual'),
  // baseline-* specs run only through `npm run test:baseline`.
  testIgnore: process.env.BASELINE_RUN ? [] : ['**/baseline-*.spec.ts'],
  outputDir: '../test-results/visual',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 1,
  timeout: 30_000,
  snapshotDir: snapshotDirFor(),
  snapshotPathTemplate: '{snapshotDir}/{projectName}/{testFileDir}/{arg}{ext}',
  reporter: [
    redact,
    ['list'],
    ['html', { outputFolder: '../playwright-report/visual', open: 'never' }],
  ],
  use: {
    baseURL: await baseUrlFor('ui'),
    // From the target file; undefined keeps Playwright's default.
    testIdAttribute: (await targetFor('ui')).ui.testIdAttribute,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      // The example apps' stored pictures differ by 1-2% between machines.
      maxDiffPixelRatio: process.env.EXAMPLE ? 0.02 : 0.002,
      threshold: 0.05,
    },
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
    },
    {
      name: 'tablet',
      use: {
        ...devices['iPad (gen 7)'],
        ...engine,
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['iPhone 14'],
        ...engine,
      },
    },
  ],
});
