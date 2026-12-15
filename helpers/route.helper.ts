import type { Locator, Page } from '@playwright/test';

// The one place that encodes "navigate, then wait for a ready marker", never networkidle.
export async function openRoute(page: Page, path: string, readyMarker: Locator): Promise<void> {
  await page.goto(path);
  await readyMarker.waitFor();
}

// Failure injection for a test of what the app does when a request goes wrong
// (docs/templates/README.md, "Depth checklist", Failure). Call it after setup, before
// the step under test.

// Every request matching `pattern` fails: `'offline'` drops the connection, a number
// answers with that HTTP status and an empty body.
export async function failRequests(
  page: Page,
  pattern: string | RegExp,
  mode: 'offline' | number
): Promise<void> {
  await page.route(pattern, (route) =>
    mode === 'offline'
      ? route.abort('internetdisconnected')
      : route.fulfill({ status: mode, body: '' })
  );
}

// A slow response with no sleep: requests matching `pattern` wait until the returned
// function is called, so the test decides when "slow" ends and can look at the page
// while it waits.
export async function holdRequests(page: Page, pattern: string | RegExp): Promise<() => void> {
  let release = (): void => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(pattern, async (route) => {
    await released;
    await route.continue();
  });
  return release;
}
