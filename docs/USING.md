# Using the workbench day to day

For someone testing their own app after the first run (`README.md` covers the first run). You ask your coding agent in plain words; this page says what happens, where things are kept and what to look after. `CORE_PRINCIPLES.md` owns the code rules and `docs/INTENT.md` owns the intent.

## Add, change and delete tests

Ask the agent. It follows `.agents/skills/change/SKILL.md`.

- **Add:** say what should be checked. The agent looks at the live app, shows the expected result in one or two plain sentences and waits for your yes before it writes anything. It then checks the checks (`npm run check`), runs only the new test in Chromium and opens the report.
- **Change:** if the app changed on purpose, tell the agent so. It shows the old and the new expectation side by side and changes the test only after your yes. If you do not say it was on purpose, a failure is treated as a failing test, not as a change.
- **Delete:** the agent names the file and what the test checks, waits for your yes, removes only that test (and the file if it is then empty) and runs the rest.
- **A test that was green now fails:** the agent follows `.agents/skills/heal/SKILL.md` and ends with one verdict: fix the test, ask you, or flag the app as wrong. A fix needs evidence of what changed on the page. A check is never loosened to pass.
- **Where things are:** your target file is `specs/<name>.target.ts`, your plan is `specs/<name>.plan.md`, your tests are in `tests/ui/<name>/` (or `tests/api/`).
- **Where was I:** ask "where was I?" and the agent reports what exists, what last ran (from `playwright-report/`), what passed and failed, and the next step.

## Logins and saved sessions

- **Guest:** nothing to do.
- **Login by form (username and password):** the target file names the variables (`usernameEnv`, `passwordEnv`). Put the values in `.env`. The tests sign in themselves.
- **SSO or one-time code:** the agent cannot sign in unattended. You sign in by hand once: it runs `npx playwright open --save-storage=<session file> <url>`, you sign in in that window and close it. The session file is written only when the window closes. The agent then loads it into its browser. This works for exploration only, not for unattended runs.
- **The session file:** `playwright/.auth/<name>.json`, or `playwright/.auth/<name>-<env>.json` when `ENV` is set. `helpers/session.helper.ts` owns the path. It is git-ignored. The agent never reads it.
- **Expired session:** if the app sends the browser back to its login page, sign in again the same way.
- A saved session carries cookies and localStorage, not sessionStorage.

## Environments

One git-ignored file per environment: `env-config/<name>.env` (any name, same keys, different values). Start from `env-config/example.env`.

```sh
cp env-config/example.env env-config/stg.env   # then fill in the secrets
ENV=stg TARGET=<name> npm run test:ui
```

- The run prints `Environment: <name> (env-config/<name>.env)`.
- Addresses per environment live in the target file, not in the env file: `environments: { stg: { ui: '...', api: '...' } }`. A missing entry fails.
- Each environment has its own saved session (see above).
- Without `ENV`, the plain `.env` is used.

## Secrets: what is stored and what never is

- **Stored, git-ignored:** `.env` and `env-config/<name>.env` (all but the blank `env-config/example.env`), and `playwright/.auth/`. Start `.env` from the blank `.env.example`.
- **In the target file:** only the names of the variables (`usernameEnv`, `passwordEnv`, `keyEnv`), never values.
- **Never in a test, fixture, target file or report:** a password, key or token. A spec that signs in with credentials from the environment calls `secretSafe(test, target)` (`helpers/secret.helper.ts`) so it records no trace. `npm run check` fails a spec that signs in without it. `helpers/redact.reporter.ts` scrubs the target's password and key from error messages, step titles and text attachments.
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

## Running in CI

`.github/workflows/playwright.yml` runs on push to `main` or `master`, on pull requests and on manual start.

- The **`check`** job runs `npm run check`. Nothing else runs until it passes.
- The **`test`**, **`independence-check`** and **`baseline`** jobs run the **example apps** (`EXAMPLE=<app>`), not your own tests.
- Running your own tests in CI is **not built**. You would add a job that sets `TARGET=<name>` and passes your secrets as GitHub secrets.

## The examples

Three public demo apps live in `examples/<app>/`: `saucedemo` (UI), `billpay` (API) and `todomvc` (baseline). Run one on request with `npm run example -- <app>`, or `EXAMPLE=<app>` with any `test:*` script. A normal run reads only `specs/`, `tests/ui`, `tests/api` and never the examples. Visual baseline screenshots of the examples are recorded in Docker (`npm run test:visual:docker`).

## What to keep fresh

- **Sessions:** re-save one when it expires (see above).
- **Secrets:** rotate them where the app requires and update `.env` or the CI secret.
- **Visual baselines:** a baseline is screenshots a human approved. Record on the same platform that will compare (Docker for shared baselines), review the images, then commit them. A baseline change is a human decision.
- **Dependencies:** run `npm audit` now and then. Keep the Docker image tag (`mcr.microsoft.com/playwright:v1.63.0-noble` in `Dockerfile`) in step with the `@playwright/test` version in `package.json`. The browser server is pinned (`@playwright/mcp@0.0.83` in `.mcp.json`); change it only with its allowlist in `scripts/guardrails/mcp-tool-allowlist.json`.
- **Updating the framework:** there is no supported way to take a newer version of this repo and keep your own tests. It is not built.

## Troubleshooting

| What you see                                                                          | What it means and what to do                                                                                                                                                               |
| :------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listen EADDRINUSE: address already in use ::1:9323` when opening a report            | An earlier report is still being served on the usual port. Use `npm run report` (it picks a free port) or `npx playwright show-report --port 0 <folder>`. Or stop the old one with Ctrl+C. |
| `API_KEY is empty. <target file> sends it in the X-API-Key header: set API_KEY in …`  | The key named in the target file has no value. Set it in `.env` (or the `ENV` file, or the CI secret). The variable name is the one the message shows.                                     |
| `ENV=<name> has no file in env-config/ (found: …)`                                    | There is no `env-config/<name>.env`. Create it from `env-config/example.env`, or fix the spelling. The message lists the files found.                                                      |
| `UI_BASE_URL is set (shell, .env or an environment file). Addresses come only from …` | Remove `UI_BASE_URL` or `API_BASE_URL` from the shell, `.env` or the env file. The address goes in the target file (per environment under `environments`).                                 |
| `EXAMPLE=<name> has no folder in examples/ (found: …)`                                | The example name is misspelt. The message lists the examples.                                                                                                                              |
| `fatal: Unable to create '…/.git/index.lock': File exists.`                           | Git thinks another git process is running. If none is, a crashed one left the lock file. Check that no git process is running, then delete `.git/index.lock`.                              |
| Browser tests fail at once with a launch error                                        | The browser is not installed. Run `npx playwright install chromium` (the agent does this on the first run).                                                                                |
| The app sends the browser to its login page                                           | The saved session expired. Sign in again (see "Logins and saved sessions").                                                                                                                |
