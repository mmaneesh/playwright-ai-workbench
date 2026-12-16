import type { Page, Request } from '@playwright/test';

// Failure injection by resource type (docs/templates/README.md, "Depth checklist",
// Failure). page.route matches URLs only, and a test body may not branch. A pattern written
// from today's paths stops matching when the app moves its assets.
export async function abortRequestsOfType(
  page: Page,
  resourceType: ReturnType<Request['resourceType']>
): Promise<void> {
  await page.route(
    (url) => url.protocol.startsWith('http'),
    (route) =>
      route.request().resourceType() === resourceType
        ? route.abort('internetdisconnected')
        : route.continue()
  );
}
