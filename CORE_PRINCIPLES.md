# Playwright AI Workbench — Core Principles

This document defines the core principles of our test automation framework. Every test, fixture, page object, and automated agent must adhere to these principles.

---

## 1. Commands

Simple, direct npm scripts with zero custom wrappers or dynamic runners.

| Command                        | Purpose                                                            |
| :----------------------------- | :----------------------------------------------------------------- |
| `ENV=<name> npm run <command>` | Load `env-config/<name>.env` directly (git-ignored, secrets only)  |
| `npm run check`                | Quality check: runs linter, format check, and typecheck            |
| `npm run test:ui`              | Run UI and E2E tests                                               |
| `npm run test:api`             | Run API contract tests                                             |
| `npm run test:visual`          | Run visual regression tests (Docker: `npm run test:visual:docker`) |
| `npm run test:audit`           | Run Accessibility, Web Vitals, and SEO audits                      |
| `npm run test:baseline`        | Run the baseline for the target named by `TARGET`                  |
| `npm run example -- <app>`     | Run one example app on request (`EXAMPLE=<app>`; never your own)   |
| `npm run eval:targets`         | Check the target-file schema and resolver cases                    |
| `npm run heal:verify <file>`   | Downgrade a heal verdict to ASK when it is not verified            |
| `npm run guardrails:check`     | Run pure TypeScript rule checker on staged/modified files          |

---

## 2. Code Standards

Native Playwright, modular composition, and high-signal diagnostics.

| Area                     | Principle                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| :----------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Dependency Injection** | Tests consume pages and services via `@fixtures`. Never instantiate `new PageObject(page)`.                                                                                                                                                                                                                                                                                                                                                                                           |
| **Locators**             | Role first; the full order is the Locator order row in section 7. Always chain `.describe('purpose')` for clear traces.                                                                                                                                                                                                                                                                                                                                                               |
| **API Contracts**        | Validate all API responses using strict Zod schemas in `types/schemas/`. Zero `any`.                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Assertions**           | Always use auto-retrying web-first assertions (`await expect(locator).toBeVisible()`).                                                                                                                                                                                                                                                                                                                                                                                                |
| **Test Steps**           | Wrap actions and assertions in native `test.step('Action description')`. No Gherkin prefixes.                                                                                                                                                                                                                                                                                                                                                                                         |
| **Exploration First**    | Inspect the real app (via Playwright CLI / MCP) before writing locators. Never guess.                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Verification**         | Pass `npm run check` and execute affected tests before considering work done.                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Universal checks**     | A check meant to apply to any target (an audit rule, a shared helper) must hold vacuously true when its subject matter doesn't exist on a given target (assert a non-compliant set is empty, not that a positive-count precondition holds first), and must never assume a category of content every target is guaranteed to have. Never reach for `test.skip()` or a conditional to route around a mismatch — both are banned guardrails (see below); redesign the assertion instead. |

---

## 3. Guardrails

Eliminate flakiness, coupling, and maintenance nightmares.

| Anti-Pattern           | Why We Avoid It                                                                                                                                                                                                                                                                                                   |
| :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **No Hard Sleeps**     | Never use `page.waitForTimeout()` or a timer as a sleep. Rely on auto-waiting assertions.                                                                                                                                                                                                                         |
| **No XPath**           | Never use `//...` or fragile CSS selector chains. Use semantic accessible locators.                                                                                                                                                                                                                               |
| **No God Objects**     | Never create a monolithic BasePage. Break UI into small components via fixtures.                                                                                                                                                                                                                                  |
| **No Pseudo-Gherkin**  | Do not write `GIVEN/WHEN/THEN` strings. Write clear, natural action descriptions.                                                                                                                                                                                                                                 |
| **No Vacuous Assert**  | Never write an assertion that cannot fail, such as a value compared with itself.                                                                                                                                                                                                                                  |
| **No Untyped Data**    | Do not use raw `.json` files. Use typed `.ts` constants (`as const`) or data factories.                                                                                                                                                                                                                           |
| **No Speculation**     | Never write code or assertions without live DOM or documented API contracts.                                                                                                                                                                                                                                      |
| **No Skip**            | Never use `test.skip()`. A check that sometimes doesn't apply must be designed to hold vacuously true (see Code Standards: Universal checks), never silently skipped.                                                                                                                                             |
| **No Conditional**     | Never use `if`/branching inside a test body. A test's path must be fixed by its setup (fixtures, project config), not decided at runtime by what the page happens to contain.                                                                                                                                     |
| **No Fixme**           | Never use `test.fixme()`. A failing test is reported, not parked.                                                                                                                                                                                                                                                 |
| **Secret Safe**        | A spec that signs in with credentials from the environment (`credentialsFromEnv`, or `openKeyPage`, which signs in when a page needs it) must call `secretSafe(test, target)` (`helpers/secret.helper.ts`), so it records no trace of what it typed. Checked by `guardrails:check` (rule `SECRET_SAFE_REQUIRED`). |
| **No Added Retries**   | Never add retries or lengthen a timeout to turn a failing test green.                                                                                                                                                                                                                                             |
| **No Unproven Change** | Never change an expected value without evidence from a documented contract, the target file or a defect entry.                                                                                                                                                                                                    |

---

## 4. Folder Structure

Domain-driven separation with single responsibilities.

| Folder                     | Contents                                                          |
| :------------------------- | :---------------------------------------------------------------- |
| `page-objects/pages/`      | Page-specific classes with locators and actions                   |
| `page-objects/components/` | Reusable UI components (header, modal, cookie banner)             |
| `tests/ui/`                | UI and end-to-end tests                                           |
| `tests/api/`               | API endpoint and contract tests                                   |
| `tests/visual/`            | Visual snapshot regression tests                                  |
| `tests/audit/`             | Accessibility (Axe-core), Web Vitals, and SEO tests               |
| `fixtures/`                | Composable fixtures for dependency injection and setup            |
| `test-data/`               | Synthetic data factories and typed static constants               |
| `types/`                   | Zod schemas, TypeScript types, and enums                          |
| `config/`                  | Independent suite configurations (`ui`, `api`, `visual`, `audit`) |
| `examples/<app>/`          | A demo app, self-contained: own target, tests, page objects, data |

---

## 5. Naming Conventions

Predictable, semantic, and descriptive. Never abbreviate or guess.

### Files & Directories

- **Directories**: `kebab-case` (`page-objects/`, `test-data/`, `tests/ui/`)
- **Pages**: `kebab-case` with `.page.ts` (`login.page.ts`, `user-profile.page.ts`)
- **Components**: `kebab-case` with `.component.ts` (`header.component.ts`, `modal.component.ts`)
- **Specs**: `kebab-case` with `.spec.ts` (`login.spec.ts`, `checkout.spec.ts`)
- **Fixtures**: `kebab-case` with `.fixture.ts` (`ui.fixture.ts`, `api.fixture.ts`)
- **Schemas**: `kebab-case` with `.schema.ts` (`user.schema.ts`, `post.schema.ts`)
- **Factories**: `kebab-case` with `.factory.ts` (`user.factory.ts`, `product.factory.ts`)
- **Static Data**: `kebab-case` with `.data.ts` (`messages.data.ts`)
- **Enums**: `kebab-case` with `.enum.ts` (`routes.enum.ts`, `roles.enum.ts`)
- **Helpers**: `kebab-case` with `.helper.ts` (`auth.helper.ts`, `date.helper.ts`)

### Code Elements

- **Classes**: `PascalCase` with suffix (`LoginPage`, `HeaderComponent`, `AuthHelper`)
- **Locators**: `camelCase` with element suffix (`emailInput`, `submitButton`, `errorBanner`)
- **Actions**: `camelCase` verb phrases (`open()`, `login()`, `searchFor()`)
- **Variables**: `camelCase` descriptive noun phrases (`authToken`, `userProfile`)
- **Constants**: `UPPER_SNAKE` for global constants (`DEFAULT_TIMEOUT`, `STORAGE_STATE_PATH`)
- **Enums**: `PascalCase` name with `UPPER_SNAKE` keys (`enum UserRole { ADMIN = 'admin' }`)
- **Types**: `PascalCase` contracts (`UserCredentials`, `ApiResponse<T>`)
- **Schemas**: `PascalCase` with `Schema` suffix (`UserSchema` -> `type User = z.infer<typeof UserSchema>`)

---

## 6. Workflow & Approvals

AI works autonomously within bounds, but halts on uncertainty.

1. **Inspect**: Check the live page or API contract first.
2. **Plan & Verify Assumptions**: Before writing code that touches more than one file or introduces new structure (new page objects, new test projects/config, a new auth pattern, a second target alongside an existing one), state the whole shape of the change first, then spend a minute confirming the load-bearing assumptions it depends on — framework defaults (e.g. Playwright's `testIdAttribute`), shared or global config scope (e.g. one `baseURL` covering every spec in a `testDir`), how new content will coexist with existing content. Verify these directly; do not assume and find out via a failed run. Prefer the simplest design that works over a speculative or conditional mechanism built "to be safe" — a wrong simple design is a smaller fix than discarding a whole parallel mechanism later.
3. **Confidence Gate**: Score plan confidence 1–10. **If confidence < 5, stop and ask the user.**
4. **Approval Gates**: Always ask before:
   - Updating visual baseline snapshots.
   - Performing destructive actions on shared environments.
   - Skipping or quarantining failing tests.
   - Modifying core framework configurations.
5. **Deliver & Verify**: Write clean code, run `npm run check`, run affected tests, and report proof.
   - A new Playwright project is not done until a CI job actually runs it. Local pass is not CI coverage — check `.github/workflows/` names the new project explicitly.
   - A shared-config change or a target removal/rename is not done until: a repo-wide search for the old identifier turns up nothing left to fix, and suites unrelated to the immediate change have been re-run to catch cross-contamination from the shared change.

---

## 7. Test Structure

How tests are organised, so every scenario is traceable and every test stays independent.

| Area                     | Rule                                                                                                                                                                                                                                                                                                                                                                                         |
| :----------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **One scenario**         | One scenario maps to one test. Data-driven variants are allowed, and each carries its scenario ID.                                                                                                                                                                                                                                                                                           |
| **Title**                | `<ID> <intent in plain language>`, for example `SC-001 search by name leaves only the matching product`.                                                                                                                                                                                                                                                                                     |
| **Tags**                 | Priority tag from Stage 2 - Scenarios (`@smoke`, `@regression`, `@edge`), plus the suite tag (`@visual`, `@audit`) where one applies.                                                                                                                                                                                                                                                        |
| **Annotations**          | Link a test to outside records with Playwright's `annotation` option. Types: `scenario`, `requirement`, `case`, `defect`. They are tool-neutral, so any reporter can map them.                                                                                                                                                                                                               |
| **Spec files**           | One spec file per feature area, in the folder for its level, named after the area.                                                                                                                                                                                                                                                                                                           |
| **Grouping**             | Group the tests of one feature area in a `test.describe` named after the area. Setup shared by the group lives inside it.                                                                                                                                                                                                                                                                    |
| **Independence**         | Every test runs alone and in any order. No shared mutable state between tests. Mechanically checked in CI by the `independence-check` job (`--repeat-each=2 --workers=4 --retries=0`), not just asserted here.                                                                                                                                                                               |
| **Page objects**         | They expose locators and actions, never assertions. No raw selectors outside page objects.                                                                                                                                                                                                                                                                                                   |
| **Locator order**        | Role, then label, then text or placeholder, then the configured test-id attribute, then a stable unique id or `data-*` as a last resort. Never XPath or CSS chains. Each step below the first carries a one-line reason as a comment on the locator. The reason for a raw `#id` is the comment `// locator-reason: <why>` directly above the line or its statement; the checker enforces it. |
| **Known defects**        | A test for an already-logged, open defect in `docs/targets/<site>-defects.md` calls `test.fail()` with a `defect` annotation naming the `DEF-ID`, so CI reports an expected failure instead of blocking the build. Remove `test.fail()` only once the defect moves to `Remediated`, then re-verify with a clean run before `Verified`.                                                       |
| **Eventual consistency** | An assertion that depends on asynchronous backend processing (a status that transitions after a write) uses `expect.poll()`, never a single immediate assertion and never `waitForTimeout`.                                                                                                                                                                                                  |

### Page object pattern

Every page object declares its locators as `readonly` `Locator` fields, set in the
constructor, each with `.describe()`. A `// locator-reason:` comment sits above any
locator that cannot use a role or a label. Actions are `async` methods. No assertions,
and no getter accessors (`get x()`); `npm run guardrails:check` rejects a getter.

```ts
export class ExamplePage {
  readonly heading: Locator;

  constructor(readonly page: Page) {
    // locator-reason: the heading has no role or label
    this.heading = page.getByTestId('title').describe('page heading');
  }

  async open(): Promise<void> {
    await this.page.goto('/');
  }
}
```

---

## 8. Database Testing Without Direct Access

Applies only when Stage 0 Intake confirms a target has data-mutating
operations (create/update/delete, via UI or API) but no direct database
access. The moment a target _does_ expose real DB access, this section is
superseded for that target - write actual `tests/db/` specs against it
instead (`docs/INTENT.md` §8); this is not the permanent approach, it's what
stands in for one.

**Core principle**: verify data integrity through observable behavior, not
storage internals. If a mutation can't be checked at the DB layer, prove it
persisted or behaved correctly through a _different_ surface than the one
that made the change - using this project's existing 11 oracles
(`docs/templates/README.md`), not new vocabulary.

| Technique                                      | Oracle              | What it catches                                                                                                                                                    | Example in this repo                                                                                                                                           |
| :--------------------------------------------- | :------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Round-trip persistence**                     | History             | A write that appears to succeed but didn't actually persist. Write via one surface, re-read via another or a fresh session - never trust the write response alone. | n/a yet - no current target needs it; would look like creating a biller via the API then confirming it via a second, independent `GET`.                        |
| **Isolation under concurrency**                | Product consistency | Two concurrent operations corrupting shared state.                                                                                                                 | `tests/api/billing-lifecycle.spec.ts`'s `isolatedUser` fixture - a unique user + payment method per run, stress-tested with two concurrent runs, no collision. |
| **Referential integrity, observed indirectly** | History             | Deleting/removing a parent resource leaving orphaned or wrongly-cascaded dependents.                                                                               | n/a yet - would look like deleting a biller via the API, then checking its bills via a `GET`, not a DB foreign-key check.                                      |
| **Idempotency / duplicate prevention**         | Purpose             | Repeating the same mutation (a retried request, a double-click) double-applying it.                                                                                | n/a yet.                                                                                                                                                       |

**Explicit non-goals**: no direct SQL assertions, no schema validation, no
transaction-level testing. Those require real DB access and this section
does not fake them.
