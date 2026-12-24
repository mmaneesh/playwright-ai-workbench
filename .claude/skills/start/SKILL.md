---
name: start
description: First-time journey for "how do I get started?" and similar. Installs what is missing, asks plain questions in one message, handles login, explores briefly, agrees expected results in plain words, then writes 3-5 web UI or API tests by default (up to 10 when the user asks for thorough coverage), runs them and opens the report.
---

# /start: first-time journey (web UI or API)

`docs/INTENT.md` §1 owns the journey; this file only sequences it. The user types
no terminal commands: run every command yourself.

**API targets** follow the same steps, limits and yeses, with these differences. A
database-only target is not supported yet (`docs/INTENT.md` §8): say so.

- Step 1: no `npx playwright install`; the browser tools are still used to explore.
- Step 2: ask the base URL, a docs or OpenAPI link if there is one, which resources,
  and how to authenticate (none, key or login).
- Steps 3-4: record the `auth` in the target file (`docs/USING.md`, "Logins and saved
  sessions"); values go in `.env`. No sign-in by hand and no setup file.
- Step 5: explore as "Exploring an API surface" in `.agents/agents/explorer.md` says.
- Step 7: tests in `tests/api/<target>/`, response schemas in `types/schemas/`
  (`CORE_PRINCIPLES.md` section 2); an API example under `examples/` shows the shape.
- Step 8: `npx playwright test --config=config/playwright.api.config.ts tests/api/<target>/`.
- Step 9: `npm run report -- playwright-report/api`.
- Step 10: audit and visual checks do not apply; say so once.

## Steps

1. **Install what is missing.** `npm ci` if `node_modules/` is absent;
   `npx playwright install chromium` for the test runs; and, when the browser tools
   report the browser is not installed,
   `npx @playwright/mcp@0.0.83 install-browser chrome-for-testing`. No restart is needed.
   If the browser tools are not connected at all, stop and point to the README
   section "AI client setup".
2. **Ask everything in one message**, in plain words: the URL; what the app does;
   which part to test; log in or continue as guest; whether its data is shared with
   others or reset by someone else (record the answer in the target file's
   `constraints`); and "are you allowed to test this?". Never ask for a password,
   token or code in chat. Use plain words only: no internal terms (skill, agent,
   background task, unattended, stage names).
3. **Record the target after a yes to the authorization question.** Write
   `specs/<target>.target.ts` as the `explorer` agent's Stage 0 describes
   (`.agents/agents/explorer.md`, schema `types/schemas/target.schema.ts`), with
   `originConfirmedOn` set to today only now. If the app has a username and
   password form and the tests will sign in, record `auth: { method: 'form' }` with
   `loginPath`, `usernameEnv` and `passwordEnv` (e.g. `MYAPP_USERNAME`,
   `MYAPP_PASSWORD`). Use `method: 'none'` only for guest, SSO or one-time codes;
   for those, add a `constraints` line saying the app needs the session in
   the session file (step 4).
4. **Login.** Guest: skip. With a `form` login, the tests sign in themselves through a
   setup file (step 7); the sign-in by hand below is only for your exploration, and for
   SSO or one-time codes. The session file path is owned by
   `helpers/session.helper.ts` (`playwright/.auth/<target>.json`, or
   `playwright/.auth/<target>-<env>.json` when `ENV` is set: one session per app and
   environment); the UI config and every setup use it, never spell it out. Otherwise run
   `npx playwright open --save-storage=<session file> <url>`, tell
   the user to sign in by hand in the window and close it. The command ends only when
   the window closes, so start it without a short time limit (in the background, or
   with no timeout) and do not stop it: the file is written only when the window is
   closed, and a killed process leaves no file. Continue only after the user says the
   window is closed and the file exists (check that it exists; never read it).
   Then load it with the browser tool `browser_set_storage_state` (`filename`: that
   path). If the app sends the browser back to its login page
   later, or tests fail on a redirect to it, the saved session expired: ask the user
   to sign in again the same way, which saves it again. Never
   read that file or `.env`, and never print, source or append to `.env`: test runs
   load it themselves. Credentials and other private values (a password, the
   signed-in user's name) always come from `.env`: never offer to type one into a
   test file, and never claim a file is free of a value unless you searched for it.
   **`.env` handling:** variable names are exactly the ones the target file names
   (`usernameEnv`, `passwordEnv`), uppercase with underscores only. Add another
   variable, and ask for any value, only if a test reads it. If `.env` does not exist, create it
   with those names blank and open it in the user's editor; if it exists, never
   overwrite it, and say which lines to add. Say exactly which value goes on which
   line. A saved session carries cookies and localStorage, not sessionStorage. SSO
   and one-time codes work for exploration only.
5. **Short exploration** of the chosen part only, with the explorer's rules
   (inspect the live app, never guess a locator). Anything created in the app while
   exploring is listed in the plan and removed, or the plan and the user are told why
   it could not be. It is not the full Stage 1
   checklist: record that in `specs/<target>.plan.md` and in its Confidence Log
   (rules and format in `specs/TEMPLATE.md`), with what was not explored under
   Unknowns, including each edge case not tried. The plan lists the risks you saw
   (`R-nnn`) and a "Coverage map" with one row per area of the app (format, and how
   to list areas, in `specs/TEMPLATE.md`): areas looked at are `Explored`, the rest `Not explored`.
   A risk the first tests will not cover gets `Not covered: R-nnn, <reason>`.
6. **Expected results in plain words**: 3-5 short statements by default of what the
   user should see, one behaviour each, each taken from the live app. Only when the
   user asks for thorough coverage, ask once in plain words whether to go up to 10;
   only a yes raises it, and never above 10. A value the app owns (a list price) is
   stated as the `test-spec` skill's "Spec rules" say. Any statement that something does or
   does not happen (for example "no confirmation appears") is checked first by doing
   the action on the live app and looking at the result; looking at the page
   without acting is not a check. A claim that cannot be checked is shown as "not
   checked" in plain words, never asserted. Say before writing anything that
   cannot be asserted. Show the results first, then one plain line saying this is a
   quick first pass and what a deeper pass adds (more of the app, unusual cases, more
   tests, and accessibility and speed checks) and that they can ask for it any time
   after these tests, then ask for the yes and wait. What the
   user reads has no words like "scenarios" or "audit". Write no test before the yes;
   apply any changes the user asks for and ask again.
7. **Write 3-5 UI tests by default** (up to 10 after the yes in step 6), one behaviour
   per test, with the `test-spec` skill (`CORE_PRINCIPLES.md` owns the rules) in
   `tests/ui/<target>/`. Signed-in and signed-out tests go in separate files ("Spec
   rules" there). For signed-in tests with a `form`
   login, add `tests/ui/<target>/auth.setup.ts`, which signs in with
   `credentialsFromEnv` (`helpers/login.helper.ts`) and saves the session
   (a UI example under `examples/` has one), and name those specs
   `*.authenticated.spec.ts`. Test data: ask what may be created, use unique values, and say so when
   cleanup is not possible. Never put a password in a spec or a report. A spec that signs in with
   credentials from the environment calls
   `test.use({ trace: 'off' })` so it records no trace. Assert every
   part of the approved expected results; do not drop one silently. When the target
   file names `usernameEnv` and the app shows who is signed in, assert the exact value
   read from that environment variable, never only its shape (such as "looks like an
   email"), with the trace off where it applies. If the app
   shows something else (a display name), say so and agree what to assert. Before the first run, follow
   "Before the first run" in the `test-spec` skill (every locator resolved on the live
   page; text assertions tolerate whitespace).
8. **Run**: format and check (`AGENTS.md`, Commands), then only that folder, Chromium
   only (add `--project=chromium-authenticated` when there are signed-in specs), with
   `TARGET` set in the environment:
   `npx playwright test --config=config/playwright.ui.config.ts --project=chromium tests/ui/<target>/`.
   Quote the real result. A failing test is reported in plain words, never loosened.
9. **Open the report** without blocking: start `npm run report` in the background (it
   picks a free port, so an earlier report cannot block it), read the address it prints
   (it can differ from run to run), open that address in the user's browser (`open` on
   macOS, `xdg-open` on Linux, `start` on Windows), and give the user that same address.
10. **Close.** Set the rows of areas whose tests passed to `Tested`. Show the user the
    areas of their app in plain words: what was tested, what was only looked at, what
    was not looked at yet. Next step 1 is the deeper pass on the highest-priority area
    not tested (below), not more of the same tests. One of the other steps offers to
    add, change or delete tests (the `change` skill handles them). If an audit ran,
    follow `docs/USING.md`, "Audit and visual checks". Format and check
    (`AGENTS.md`, Commands), then end as `AGENTS.md`, "How every step ends", says.

## The deeper pass

The 3-5 test limit applies to the quick first pass only. Before the first deeper pass,
and when the user asks what is left, survey the app without testing it: look through its
navigation and the links on its main pages (for an API, its docs or endpoints), add any
area missing from the plan's coverage map, and say which parts you could not see (such as
signed-in pages). Show a numbered list of every area: its state (not explored, explored or
tested), one line on why it matters, in the order you recommend, and how many there are.
The user picks an area or names a feature; "go" (or any clear sign-off) takes the first
one not tested.

Work on that one area only: mark its row `In` and run the `explore-app-and-find-bugs`, `scenarios` and
`test-spec` skills for it. Tell the user in plain words what the pass checks
(`docs/USING.md`, "What a deeper pass checks"), then show the risk list for the area and
ask for one yes before any scenario becomes a test. The pass is done when the Done
criteria of those stages say so (their skill and agent files own them); the stage
Confidence Log entries and the coverage map must agree, as `npm run docs:check` checks.
Then ask what is next: another area, a different order, or stop. An area that cannot be
finished is left open, with the reason under Unknowns.

## Done / stop conditions

**Done when**: the user said yes to the expected results, 3-5 tests by default (up to
10 after that yes) ran against the real app with the result quoted, the report is
open, and the user was offered add, change and delete.
**Stop and ask when**: the user is not allowed to test the app or has not said;
the app needs SSO or a one-time code for an unattended run (say that this is not
supported); the app cannot be reached; or an expected result cannot be taken from
the live app. Report the specific blocker; never invent an outcome.
