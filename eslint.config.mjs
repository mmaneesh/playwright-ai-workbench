import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default defineConfig([
  {
    ignores: [
      'node_modules/**',
      'test-results/**',
      'playwright-report/**',
      'blob-report/**',
      '.husky/_/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommended],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
    },
  },
  {
    ...playwright.configs['flat/recommended'],
    files: ['tests/**/*.ts', 'examples/*/tests/**/*.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-focused-test': 'error',
      'playwright/no-skipped-test': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-conditional-in-test': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      // The same anti-patterns scripts/guardrails/check-rules.ts looks for, plus the ones the
      // plugin knows better than a text match (it reads the code, not the lines).
      'playwright/expect-expect': 'error',
      'playwright/missing-playwright-await': 'error',
      'playwright/no-conditional-expect': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-wait-for-selector': 'error',
      'playwright/no-commented-out-tests': 'error',
      'playwright/valid-title': 'error',
    },
  },
  {
    // Page objects, fixtures and helpers are not tests, so only the rules that make sense
    // outside a test body apply: no fixed waits, no forced actions, no pause, no networkidle.
    plugins: { playwright: playwright.configs['flat/recommended'].plugins.playwright },
    files: [
      'page-objects/**/*.ts',
      'fixtures/**/*.ts',
      'helpers/**/*.ts',
      'examples/*/page-objects/**/*.ts',
      'examples/*/fixtures/**/*.ts',
      'examples/*/helpers/**/*.ts',
    ],
    rules: {
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-wait-for-selector': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/missing-playwright-await': 'error',
    },
  },
]);
