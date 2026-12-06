import '../helpers/env.helper';
import { defineConfig } from '@playwright/test';
import { testDirFor } from '../helpers/suite.helper';
import { baseUrlFor } from '../helpers/target.helper';

export default defineConfig({
  testDir: testDirFor('api'),
  outputDir: '../test-results/api',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // No retries: a retried run would hide a payment that failed all its attempts (D-030).
  retries: 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 30_000,
  reporter: [['list'], ['html', { outputFolder: '../playwright-report/api', open: 'never' }]],
  use: {
    baseURL: await baseUrlFor('api'),
    trace: 'retain-on-failure',
  },
});
