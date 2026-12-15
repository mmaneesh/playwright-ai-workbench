import type { Locator, Page, Request } from '@playwright/test';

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

// Every request of one resource type (for example 'image') fails, whatever its URL: a
// pattern written from today's paths stops matching when the app moves its assets (a path
// pattern matched nothing on the CI run of SC-022 while a local run still passed).
export async function failRequestsOfType(
  page: Page,
  resourceType: ReturnType<Request['resourceType']>,
  mode: 'offline' | number
): Promise<void> {
  await page.route(
    (url) => url.protocol.startsWith('http'),
    (route) => {
      if (route.request().resourceType() !== resourceType) return route.continue();
      return mode === 'offline'
        ? route.abort('internetdisconnected')
        : route.fulfill({ status: mode, body: '' });
    }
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
