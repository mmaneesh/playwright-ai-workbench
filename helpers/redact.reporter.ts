import fs from 'node:fs';
import type { Reporter, TestCase, TestResult, TestStep } from '@playwright/test/reporter';

// Replaces the value of each named environment variable (a password, a key) wherever a
// finished test left it in text: error messages, step titles (a typed value is part of
// the step title, `Fill "..."`) and text attachments such as the failure
// page snapshot (error-context.md). Listed before the html reporter, so the report
// copies the clean files. Traces are not scrubbed: tests with credentials record none.

const MARK = '[redacted]';

export default class RedactReporter implements Reporter {
  private values: string[];

  constructor(options: { envNames?: string[] } = {}) {
    // REDACT_ENV_NAMES: the same list, for runs that choose their reporters on the command line.
    const listed = (process.env.REDACT_ENV_NAMES ?? '').split(',').filter(Boolean);
    this.values = [...(options.envNames ?? []), ...listed]
      .map((name) => process.env[name] ?? '')
      .filter((value) => value.length >= 4)
      .sort((a, b) => b.length - a.length);
  }

  private clean(text: string): string {
    return this.values.reduce((out, value) => out.split(value).join(MARK), text);
  }

  private cleanStep(step: TestStep): void {
    step.title = this.clean(step.title);
    if (step.error?.message) step.error.message = this.clean(step.error.message);
    step.steps.forEach((child) => this.cleanStep(child));
  }

  onTestEnd(_test: TestCase, result: TestResult): void {
    if (this.values.length === 0) return;
    for (const error of result.errors) {
      for (const key of ['message', 'stack', 'snippet'] as const) {
        if (error[key]) error[key] = this.clean(error[key]);
      }
    }
    result.steps.forEach((step) => this.cleanStep(step));
    for (const attachment of result.attachments) {
      const textual = /^text\/|json$/.test(attachment.contentType);
      if (!textual) continue;
      if (attachment.path && fs.existsSync(attachment.path)) {
        const before = fs.readFileSync(attachment.path, 'utf-8');
        const after = this.clean(before);
        if (after !== before) fs.writeFileSync(attachment.path, after);
      } else if (attachment.body) {
        attachment.body = Buffer.from(this.clean(attachment.body.toString('utf-8')));
      }
    }
  }
}
