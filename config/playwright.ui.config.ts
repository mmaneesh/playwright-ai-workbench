import '../helpers/env.helper';
import { defineConfig, devices } from '@playwright/test';
import { testDirFor } from '../helpers/suite.helper';
import { redactReporter } from '../helpers/secret.helper';
import { sessionFileFor } from '../helpers/session.helper';
import { baseUrlFor, targetFor } from '../helpers/target.helper';

const redact = await redactReporter('ui');
const session = await sessionFileFor();

export default defineConfig({
  testDir: testDirFor('ui'),
  outputDir: '../test-results/ui',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 30_000,
  reporter: [
    redact,
    ['list'],
    ['html', { outputFolder: '../playwright-report/ui', open: 'never' }],
  ],
  use: {
    baseURL: await baseUrlFor('ui'),
    // From the target file; undefined keeps Playwright's default.
    testIdAttribute: (await targetFor('ui')).ui.testIdAttribute,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: ['**/*.setup.ts', '**/*.authenticated.spec.ts'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testIgnore: ['**/*.setup.ts', '**/*.authenticated.spec.ts'],
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testIgnore: ['**/*.setup.ts', '**/*.authenticated.spec.ts'],
    },
    // Logs in once, saves the session; everything tagged *.authenticated.spec.ts reuses
    // it instead of re-logging-in per test. storageState is just serialized cookies/
    // origin storage, so one login run covers all three browser-authenticated projects.
    // Setup types the credentials: no trace, which would record every typed value.
    { name: 'setup', testMatch: '**/*.setup.ts', use: { trace: 'off' } },
    {
      name: 'chromium-authenticated',
      testMatch: '**/*.authenticated.spec.ts',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: session },
    },
    {
      name: 'firefox-authenticated',
      testMatch: '**/*.authenticated.spec.ts',
      dependencies: ['setup'],
      use: { ...devices['Desktop Firefox'], storageState: session },
    },
    {
      name: 'webkit-authenticated',
      testMatch: '**/*.authenticated.spec.ts',
      dependencies: ['setup'],
      use: { ...devices['Desktop Safari'], storageState: session },
    },
  ],
});
