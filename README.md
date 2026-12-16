# Playwright AI Workbench

An agentic QA repository. You bring an application and a coding agent. The agent does what a good QA engineer does: asks what is being tested, explores the live app, agrees in plain words what "correct" means, writes Playwright tests, runs them and opens the report. A human decides what merges.

It is for starting a new test suite for a web app or API. Bringing in an existing Playwright suite is not supported yet. The full journey has been proven on Claude Code only.

**Coding agents:** read `AGENTS.md` first, then follow `.agents/skills/start/SKILL.md` for "how do I get started?".

## How it is built

- **An agent** (the coding agent you bring) does the work and types the commands. You do not run terminal commands for the first test.
- **Skills** (`.agents/skills/`) are short step lists for each job: `start`, `change`, `explore`, `scenarios`, `test-spec`, `heal`, `pr-review`, `claims-audit`. Two standing agents, `explorer` and `verifier`, exist only where isolation or restricted permissions matter.
- **Guardrails** stop bad tests mechanically: a rules checker (no fixed waits, no XPath, no `any`, no sign-in with tracing on), a docs checker, lint, format and typecheck. `npm run check` runs them all.
- **Playwright** runs the tests. A browser server (`@playwright/mcp`, configured in `.mcp.json`) lets the agent look at the live app.

The first-time journey, step by step (`docs/INTENT.md` §1 owns it):

1. You ask how to get started.
2. The agent installs whatever is missing.
3. It asks its plain questions in one message: the address, what the app does, which part to test, how login works, and whether you are allowed to test it.
4. It handles login: you continue as a guest, or you sign in by hand once in a window it opens. With a username and password form, the tests then sign in themselves from `.env`.
5. It looks around the part you chose, briefly.
6. It shows what it expects to see, in plain words, and waits for your yes.
7. It writes 3-5 tests by default (up to 10 if you ask for thorough coverage and say yes), runs them and opens the report. This is a quick first pass.
8. It shows which areas of your app are tested and which are not, and you pick the one to go deeper on; it suggests the most important untested area first (what a deeper pass checks: `docs/USING.md`). It also offers to add, change or delete tests.

<a href="https://mmaneesh.github.io/playwright-ai-workbench/diagrams/workbench-flow.html">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/workbench-flow-dark.svg">
    <img alt="How a request moves: you ask, the agent learns the app, you agree what is correct, it writes tests, checks run, and loops send work back until it holds up or stops to ask you" src="docs/diagrams/workbench-flow.svg" width="100%">
  </picture>
</a>

The picture highlights one step at a time, with the steps that feed it and the steps it leads to. [Open the interactive version](https://mmaneesh.github.io/playwright-ai-workbench/diagrams/workbench-flow.html): hover a step to see what feeds it and what comes out. The "Still" button turns motion on.

The loops are instructions the agent follows, not a program that drives it. Some steps are checked by code, such as `npm run check`. The review step belongs to the deeper path, not the quick first run.

## Get started

**Have ready:**

- Node.js 22 or newer (the repo pins 24 in `.node-version`), npm, Git and internet access.
- A coding agent, installed and signed in. Use the vendor's own install page; this repo gives no install command. For Claude Code: https://docs.claude.com/en/docs/claude-code/overview. Claude Code is the one that has been tested.
- The address of a web app you are allowed to test.

**Platforms:** macOS has been run (headless agent trials). In this repository, CI runs the checks and example suites on Ubuntu Linux (every pull request and every merge to `main` runs the full suite: all browsers, API, visual, audit and baseline), not the agent journey. A Windows leg runs the checks only (no browser tests), and passes; the agent journey on Windows has not been run (`docs/maintainers/BACKLOG.md`). In headless trials, Claude Code, Codex and Antigravity each ran intake and the baseline on fresh sites.

1. Clone the repo, open a terminal in the cloned folder and start your coding agent there. It must be started inside the folder so it reads `AGENTS.md`.
2. Ask: **"how do I get started?"**
3. The agent installs what is missing, then asks in one message: the app's address, what it does, which part to test, whether to log in or continue as a guest, and whether you are allowed to test it.
4. **You:** answer; say yes only if you are allowed to test the app (this is recorded in the target file as `originConfirmedOn`); if the app needs a login, sign in by hand in the window it opens and close it; read the expected results it shows you and say yes or ask for changes. Passwords and keys never go in chat. They go in `.env`.
5. **You get:** a target file `specs/<name>.target.ts`, a living plan `specs/<name>.plan.md`, 3-5 tests by default (up to 10 on request) in `tests/ui/<name>/`, a real pass or fail result, and the HTML report opened in your browser (also at `playwright-report/ui`). For an API, tests go in `tests/api/<name>/` and the report is in `playwright-report/api`.

**What the first run looks like** (wording from a real trial):

- You ask "how do I get started?" The agent installs what is missing, then asks, in one message: the app's URL, what it does, which part to test, whether to continue as a guest or sign in, and "are you allowed to test this app?"
- You answer. It explores briefly, then shows the expected results and waits:

  > **Recover password page** 3. The page shows the heading "Recover Password", one email field and a "Recover Password" button. 6. Typing a valid address and submitting shows: "An email with the new password has been sent to ... Please verify your inbox!"
  >
  > **What I can't check:** whether a real email is sent. ... Reply **yes**, or tell me what to change.

- You say yes. It writes the tests, runs them and reports in plain words, for example "4 passed, 1 failed". A failing test is reported, never loosened, and you decide what happens next.
- The HTML report opens in your browser and the agent gives you its address (it can differ from run to run).

After that, ask the agent to add, change or delete a test, or read `docs/USING.md`.

## What it can do

- Take a web app from "how do I get started?" to passing tests and a report, without you typing commands.
- Add, change and delete tests on request. A change you say was intentional is made only after you see the old and new expectation and say yes.
- Diagnose a test that was green and now fails: fix the test, ask you, or flag the app as wrong. It never loosens a check to make it pass.
- Run ready-made checks for a target: a baseline (`npm run test:baseline`) and an audit (accessibility, SEO, web vitals). Run your own UI, API contract and visual tests. See `CORE_PRINCIPLES.md` for the commands and `docs/USING.md` for what the audit and visual checks cover.
- Keep passwords and API keys out of tests, traces and reports, with a guardrail that fails a test that signs in without protecting them.
- Run `npm run check` in GitHub Actions (`.github/workflows/playwright.yml`). Your own tests are not run in CI.
- Show the framework working on two public demo apps in `examples/` (`npm run example -- <app>`).

## What it cannot do

- The first-time journey covers a **web UI or an API**. Database testing is aspirational (`docs/INTENT.md` §8; `docs/templates/DB_WITHOUT_ACCESS.md` covers targets with no database access).
- Logins by SSO or one-time code work for exploration only. Unattended runs are not supported for them (`docs/INTENT.md` §1).
- One saved login session per app and environment. A saved session carries cookies and localStorage, not sessionStorage.
- It never reads `.env` or saved session files, never commits, never opens a pull request unless you ask, and publishes nothing outside the repo.
- Updating the framework without losing your own tests is **not built**. No supported path exists yet.
- Only Claude Code has been tested on the current journey (see the table below).

## What is expected of you

- Test only apps you are allowed to test, and say so honestly when asked. The agent records the address you confirmed. If the app moves to another address, it asks you again before it goes there.
- Decide: say yes or no to the expected results; decide what merges.
- Keep secrets in `.env` or `env-config/<name>.env` (git-ignored), never in chat, tests or target files.
- Refresh a saved session when it expires, and review any visual baseline before committing it.
- Run `npm run check` before you commit. The Husky hook runs a lighter version on commit.

## Support

| Agent       | Current journey | Notes                                                                                                                                               |
| :---------- | :-------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Code | tested          | Headless runs on public practice sites, 2026-12-06. Agent version not recorded.                                                                     |
| Codex       | not yet tested  | An earlier version of the journey passed on 2026-12-04; that result does not carry over.                                                            |
| Antigravity | not yet tested  | An earlier version of the journey passed on 2026-12-04; that result does not carry over. The explorer subagent did not start (trial of 2026-12-07). |
| Cursor      | not yet tested  |                                                                                                                                                     |
| Gemini CLI  | not yet tested  |                                                                                                                                                     |

A headless agent run is not a human trial. The Phase 5 results are in `docs/maintainers/ARCHIVE.md`; open trials are in `docs/maintainers/BACKLOG.md`.

## AI client setup

The agent needs the browser tool to look at your app. Each client reads its own config, and all three start the same pinned `@playwright/mcp@0.0.83` server (isolated, headless, with `--caps=storage,network`: storage so it can load a saved login, and network so the explorer can simulate failures):

| Client      | Project instructions      | Browser tool config       |
| :---------- | :------------------------ | :------------------------ |
| Claude Code | `CLAUDE.md` → `AGENTS.md` | `.mcp.json`               |
| Codex       | `AGENTS.md`               | `.codex/config.toml`      |
| Antigravity | `GEMINI.md` / `AGENTS.md` | `.agents/mcp_config.json` |

The agent installs the browser it needs itself (`npx @playwright/mcp@0.0.83 install-browser chrome-for-testing`); Google Chrome is not required. Running tests needs no AI and no provider API key.

## What is coming next

Next:

- Trials on a new app and on agents other than Claude Code.
- A "continue testing this app" step that resumes from the plan and the last report.

Later, when someone asks:

- CI for your own tests.
- Checking an existing Playwright suite.
- Keeping tests safe through framework upgrades.

None of this is built yet. Ideas, known gaps and what was deliberately dropped are in `docs/maintainers/BACKLOG.md`; nothing there is promised.

## Learn more

- `docs/USING.md`: day-to-day use and upkeep (tests, logins, environments, secrets, reports, CI, troubleshooting).
- `CORE_PRINCIPLES.md`: code standards, guardrails, commands and folder structure.
- `docs/INTENT.md`: what the project is for. It is the final word if anything conflicts.
- `AGENTS.md`: the entry point for any agent.
- `docs/LOG.md`: framework decisions and lessons. `docs/maintainers/BACKLOG.md`: what is next; `docs/maintainers/ARCHIVE.md`: the v2 layer checklists and Phase 5 results.
- `CONTRIBUTING.md` and `SECURITY.md`.

MIT licensed (`LICENSE`).
