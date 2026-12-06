import '../helpers/env.helper';
import { defineConfig, devices } from '@playwright/test';
import { testDirFor } from '../helpers/suite.helper';
import { redactReporter } from '../helpers/secret.helper';
import { baseUrlFor } from '../helpers/target.helper';

const redact = await redactReporter('ui');

export default defineConfig({
  testDir: testDirFor('audit'),
  // baseline-* specs run only through `npm run test:baseline`.
  testIgnore: process.env.BASELINE_RUN ? [] : ['**/baseline-*.spec.ts'],
  outputDir: '../test-results/audit',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 2,
  timeout: 30_000,
  reporter: [
    redact,
    ['list'],
    ['html', { outputFolder: '../playwright-report/audit', open: 'never' }],
  ],
  use: {
    baseURL: await baseUrlFor('ui'),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'audit-chrome',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
    },
  ],
});
