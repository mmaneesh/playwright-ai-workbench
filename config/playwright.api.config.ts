import '../helpers/env.helper';
import { defineConfig } from '@playwright/test';
import { testDirFor } from '../helpers/suite.helper';
import { apiTrace, redactReporter } from '../helpers/secret.helper';
import { baseUrlFor, targetFor } from '../helpers/target.helper';

// Requests carry the secret of a login or key: no trace when the target has one.
const trace = apiTrace(await targetFor('api'));
const redact = await redactReporter('api');

export default defineConfig({
  testDir: testDirFor('api'),
  outputDir: '../test-results/api',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // No retries: a retried run would hide a payment that was declined twice (D-030).
  retries: 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 30_000,
  reporter: [
    redact,
    ['list'],
    ['html', { outputFolder: '../playwright-report/api', open: 'never' }],
  ],
  use: {
    baseURL: await baseUrlFor('api'),
    trace,
  },
});
