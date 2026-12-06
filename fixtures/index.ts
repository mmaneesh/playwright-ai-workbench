import { test as base } from '@playwright/test';

// The user's own fixtures go here (extend or merge tests). The example apps keep theirs
// in examples/<app>/fixtures and never load into a user's run.
export const test = base;
export { expect } from '@playwright/test';
