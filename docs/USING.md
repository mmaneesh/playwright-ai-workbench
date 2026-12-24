# Using the workbench day to day

For someone testing their own app after the first run (`README.md` covers the first run). You ask your coding agent in plain words; this page says what happens, where things are kept and what to look after. `CORE_PRINCIPLES.md` owns the code rules and `docs/INTENT.md` owns the intent.

## Add, change and delete tests

Ask the agent. It follows `.agents/skills/change/SKILL.md`. Each step ends with the next steps; say "go" (or any clear sign-off) to take the first.

- **Add:** say what should be checked. The agent looks at the live app, shows the expected result in one or two plain sentences and waits for your yes before it writes anything. It then checks the checks (`npm run check`), runs only the new test in Chromium and opens the report.
- **Change:** if the app changed on purpose, tell the agent so. It shows the old and the new expectation side by side and changes the test only after your yes. If you do not say it was on purpose, a failure is treated as a failing test, not as a change.
- **Delete:** the agent names the file and what the test checks, waits for your yes, removes only that test (and the file if it is then empty) and runs the rest.
- **A test that was green now fails:** the agent follows `.agents/skills/heal/SKILL.md` and ends with one verdict: fix the test, ask you, or flag the app as wrong. A fix needs evidence of what changed on the page. A check is never loosened to pass.
- **Where things are:** your target file is `specs/<name>.target.ts`, your plan is `specs/<name>.plan.md`, your tests are in `tests/ui/<name>/` (or `tests/api/<name>/`). With `TARGET=<name>` set, `test:ui` and `test:api` run only that app's folder.
- **Shared account or cart:** use one test account per tester. Tests that change the same account or cart are kept in one file so they do not run at the same time in one browser; to run them in several browsers or repeatedly, add `--workers=1`.
- **Known defects:** a test for a logged defect is marked as an expected failure just before the check that shows it, with only that check after it, so anything that breaks earlier still fails the run.
- **Signed in and signed out:** these tests are kept in separate files.
- **Where was I:** ask "where was I?" and the agent reports what exists, what last ran (from `playwright-report/`), what passed and failed, and the next step.
- **Find bugs on a page or flow:** ask to hunt bugs on a specific URL or flow; the agent explores it, lists `Confirmed` and `Suspected` findings in the defect ledger without writing test code, and writes a repro test only if you ask.

## What a deeper pass checks

The agent first lists the areas of your app (or the resource families of your API): what state each is in, why it matters, and the order it recommends. You pick one, or name a feature. It does not test anything to make that list, and after each area it asks what you want next.

A deeper pass takes one area of your app at a time and looks at it the way an experienced tester would. For each area it works through four groups, and records in your plan which it tried and, for the others, why not:

- **Normal use:** the intended flow works with ordinary valid input.
- **Wrong input:** empty, invalid, too long, odd or hostile input is refused with a message you could act on.
- **Edges:** none, one and many items; limits; double-clicks; refreshing or going back halfway; a small screen; signed out; keyboard only.
- **Things going wrong:** a request that fails, a slow response, the network dropping, an expired login. The app should say what happened and recover.

On every page it also reads the console and failed requests, tabs through the page, and looks for missing image descriptions and control names and weak cookie or header settings. These checks come from common testing practice (`docs/templates/README.md` owns the lists) and are chosen because they are where real apps tend to break. A problem is logged only if it repeats on a second fresh load, with the steps and proof. The agent stays inside the addresses you confirmed, and asks before it creates, changes or deletes anything on shared or live data.

## Logins and saved sessions

- **Guest:** nothing to do.
- **Login by form (username and password):** the target file names the variables (`usernameEnv`, `passwordEnv`). Put the values in `.env`. The tests sign in themselves.
- **API that logs in for a token:** record `auth: form` in the target file and write the login in your own fixture. API runs record no trace when the target has a login or key; adding `--trace on` on the command line still records secrets.
- **SSO or one-time code:** the agent cannot sign in unattended. You sign in by hand once: it runs `npx playwright open --save-storage=<session file> <url>`, you sign in in that window and close it. The session file is written only when the window closes. The agent then loads it into its browser. This works for exploration only, not for unattended runs.
- **The session file:** `playwright/.auth/<name>.json`, or `playwright/.auth/<name>-<env>.json` when `ENV` is set. `helpers/session.helper.ts` owns the path. It is git-ignored. The agent never reads it.
- **Expired session:** if the app sends the browser back to its login page, or tests fail on a redirect to it, the saved session expired: sign in again the same way to save it again.
- A saved session carries cookies and localStorage, not sessionStorage.

## Environments

One git-ignored file per environment: `env-config/<name>.env` (any name, same keys, different values). Start from `env-config/example.env`.

```sh
cp env-config/example.env env-config/stg.env   # then fill in the secrets
ENV=stg TARGET=<name> npm run test:ui -- --project=chromium
```

- The run prints `Environment: <name> (env-config/<name>.env)`.
- Addresses per environment live in the target file, not in the env file: `environments: { stg: { ui: '...', api: '...' } }`. A missing entry fails.
- Each environment has its own saved session (see above).
- Without `ENV`, the plain `.env` is used.

## Secrets: what is stored and what never is

- **Stored, git-ignored:** `.env` and `env-config/<name>.env` (all but the blank `env-config/example.env`), and `playwright/.auth/`. Start `.env` from the blank `.env.example`.
- **In the target file:** only the names of the variables (`usernameEnv`, `passwordEnv`, `keyEnv`), never values.
- **Never in a test, fixture, target file or report:** a password, key or token. A spec that signs in with credentials from the environment calls `test.use({ trace: 'off' })` so it records no trace. `npm run check` fails a spec that signs in without it. `helpers/redact.reporter.ts` scrubs the target's password and key from error messages, step titles and text attachments.
- **Never typed in chat.** The agent never reads `.env` or session files.
- **In CI:** use GitHub secrets named as in the target file. The agent tells you which to add and never adds them.
- **Public demo values** (login names and a demo key of the example apps) are in `examples/<app>/demo.env`. They are shown on those demo sites themselves and are used only when an example runs.

## Reports

Each suite writes its own HTML report to `playwright-report/<suite>` (`ui`, `api`, `visual`, `audit`).

```sh
npm run report                          # the last UI run
npm run report -- playwright-report/api # another suite
```

The report is served on a free port and the address is printed. Press Ctrl+C to stop it. After a run, the agent opens the report itself and gives you the address.

## Audit and visual checks

To check your web app for accessibility, speed and search-engine basics, ask the agent to run the audit, or run `TARGET=<name> npm run test:audit` yourself. A red result usually means the check found a problem in your app, not that the check is broken. Ask the agent to record what it found and run the audit again. No problem is marked as accepted unless you say yes.

### Words used here

- **Key page:** a page listed in your target file for the ready-made checks to visit. Example: `keyPages: [{ path: '/', requiresLogin: false }, { path: '/account', requiresLogin: true }]`.
- **`requiresLogin`:** says whether a key page is seen only after signing in. Example: `true` for an account page, `false` for a help page.
- **`knownDefects`:** a list in the target file of accessibility problems you have accepted for now, so the check stops failing on them. Example: `{ check: 'accessibility', rule: 'color-contrast', selectors: ['.footer-note'], reason: 'accepted until the redesign', recordedOn: '2026-01-15' }`.

### Running it

The first run writes only UI tests. It does not run the audit or record screenshots; ask the agent to.

- **Audit** (ready-made, reads your target file): `TARGET=<name> npm run test:audit`. Report: `playwright-report/audit`.
- **Visual:** `npm run test:visual` runs only visual tests written for your app, and the ready-made `baseline-*` file is left out, so a new app has none and the run ends with "No tests found". `TARGET=<name> npm run test:baseline` is the visual coverage a new app has: one screenshot of the first visit to each key page, at three sizes, in Chromium. The first run only records, and only if every key page loads (accessibility or speed findings do not block it); later runs compare and fail when more than 0.2% of pixels differ. For a page with moving data, drop it from `keyPages` (the audit then skips it too) or write your own visual test with a `mask`. Your own visual tests also allow 0.2%, so `mask` anything that changes, and compare on the platform that recorded. Baseline screenshots recorded on macOS or Windows are git-ignored; your own visual tests' pictures are not. Run your own with `TARGET=<name> npm run test:visual -- tests/visual/<name>`; without the folder, every app's visual tests run.

### What the audit covers

It runs in Chromium at 1280x720.

- The accessibility scan and web vitals (page speed measures) visit every key page in the target file.
- The two SEO (search) checks visit only `/`, signed out. Form labels, page language and image text are part of the accessibility scan, so list `/` in `keyPages`.
- A key page with `requiresLogin` is signed in to with the form login values from the environment; key pages listed after it are then visited signed in too.
- No saved session is used. With SSO or a one-time code, a `requiresLogin` page stops the scan with an error.
- Apart from `/`, pages not listed as key pages are not audited.

### When it is red

A red audit usually means findings about the app, not broken tests.
Not a finding: a setup or reachability error such as a missing login value, a web vital reported as not measured, or an out-of-date `knownDefects` entry.

- Record them in `docs/targets/<name>-defects.md`, following `docs/templates/DEFECT_LEDGER.template.md`.
- `knownDefects` in the target file covers only the check that reads it: the accessibility scan of the key pages. An entry is written only after you say yes.
- Every other check stays red. The shared audit files are not edited.
- After recording, run the audit again.

What the agent tells you: what each part found (accessibility, speed, search engines), even when it found nothing. Before asking you to accept a problem, it says what will be added to the target file, which check stops failing on it, that every other problem stays red, that it stays accepted until the entry is removed (and the check fails again if the affected elements change), and the exact reply that means yes.

## Running in CI

`.github/workflows/playwright.yml` runs on push to `main` or `master`, on pull requests and on manual start.

- In the workbench's own repository, **every pull request, every push to `main` or `master` (every merge) and every manual start** runs everything: `check` on Linux and Windows, all nine example legs (Chromium, Firefox and WebKit, signed in and not, `api`, `audit`, `visual`), `baseline` and `independence-check`. Everything is tested before it merges. The legs are listed in the `test` job's matrix; every Playwright project runs in CI (`L-008`).
- The examples use public demo sites you do not control. If a leg fails for a reason that has nothing to do with your change (a site is down or slow), open the failed job, read the error, and re-run the failed jobs before blaming the change. A real failure is fixed in the code, never by a retry setting.

- The **`check`** job runs `npm run check`. Nothing else runs until it passes. **`check-windows`** runs `npm ci` and `npm run check` on Windows (no browsers). In the workbench's own repository both run `npm run check:maintainer`, which adds the example apps' evals.
- The **`test`**, **`independence-check`** and **`baseline`** jobs run the **example apps** (`EXAMPLE=<app>`), not your own tests. They are skipped in your copy of the repository.
- Running your own tests in CI is **not built**. You would add a job that sets `TARGET=<name>` and passes your secrets as GitHub secrets.

## The examples

Two public demo apps live in `examples/<app>/`: `saucedemo` (UI) and `billpay` (API). Run one on request with `npm run example -- <app>`, or `EXAMPLE=<app>` with any `test:*` script. They are there to check the workbench itself; you never need to run them. A normal run reads only `specs/`, `tests/ui`, `tests/api` and never the examples. Visual baseline screenshots of the examples are recorded in Docker (`npm run test:visual:docker`).

## What to keep fresh

- **Sessions:** re-save one when it expires (see above).
- **Secrets:** rotate them where the app requires and update `.env` or the CI secret.
- **Visual baselines:** a baseline is screenshots a human approved. Record on the same platform that will compare (Docker for shared baselines), review the images, then commit them. A baseline change is a human decision.
- **Dependencies:** run `npm audit` now and then. Keep the Docker image tag (`mcr.microsoft.com/playwright:v1.63.0-noble` in `Dockerfile`) in step with the `@playwright/test` version in `package.json`. The browser server is pinned (`@playwright/mcp@0.0.83` in `.mcp.json`); change it only with its allowlist in `scripts/guardrails/mcp-tool-allowlist.json`.
- **Updating the framework:** there is no supported way to take a newer version of this repo and keep your own tests. It is not built.

## Troubleshooting

<!-- prettier-ignore -->
| What you see | What it means and what to do |
| :-- | :-- |
| `listen EADDRINUSE: address already in use ::1:9323` when opening a report | An earlier report is still being served on the usual port. Use `npm run report` (it picks a free port; `npm run report -- <folder>` for another suite). Or stop the old one with Ctrl+C. |
| `API_KEY is empty. <target file> sends it in the X-API-Key header: set API_KEY in …` | The key named in the target file has no value. Set it in `.env` (or the `ENV` file, or the CI secret). The variable name is the one the message shows. |
| `ENV=<name> has no file in env-config/ (found: …)` | There is no `env-config/<name>.env`. Create it from `env-config/example.env`, or fix the spelling. The message lists the files found. |
| `UI_BASE_URL is set (shell, .env or an environment file). Addresses come only from …` | Remove `UI_BASE_URL` or `API_BASE_URL` from the shell, `.env` or the env file. The address goes in the target file (per environment under `environments`). |
| `EXAMPLE=<name> has no folder in examples/ (found: …)` | The example name is misspelt. The message lists the examples. |
| `fatal: Unable to create '…/.git/index.lock': File exists.` | Git thinks another git process is running. If none is, a crashed one left the lock file. Check that no git process is running, then delete `.git/index.lock`. |
| Browser tests fail at once with a launch error | The browser is not installed. Run `npx playwright install chromium` (the agent does this on the first run). |
| The site refuses requests or returns 429 | It is limiting you. Stop, wait, then run again with `--workers=1`. |
| The app sends the browser to its login page, or tests fail on a login redirect | The saved session expired. Sign in again (see "Logins and saved sessions"). |
