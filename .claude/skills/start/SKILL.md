---
name: start
description: First-time journey for "how do I get started?" and similar. Installs what is missing, asks plain questions in one message, handles login, explores briefly, agrees expected results in plain words, then writes 3-5 web UI tests by default (up to 10 when the user asks for thorough coverage), runs them and opens the report.
---

# /start: first-time journey (web UI)

`docs/INTENT.md` §1 owns the journey; this file only sequences it. The user types
no terminal commands: run every command yourself. Do not commit, push or open a
pull request. A human decides what merges.

**Web UI only.** If the request is an API or a database, say that this slice
covers web UI only, and offer in plain words to explore it for deeper work (the
`explore` skill; do not name it to the user).

## Steps

1. **Install what is missing.** `npm ci` if `node_modules/` is absent;
   `npx playwright install chromium` for the test runs; and, when the browser tools
   report the browser is not installed,
   `npx @playwright/mcp@0.0.83 install-browser chrome-for-testing`. No restart is needed.
   If the browser tools are not connected at all, stop and point to the README
   section "AI client setup".
2. **Ask everything in one message**, in plain words: the URL; what the app does;
   which part to test; log in or continue as guest; and "are you allowed to test
   this?". Never ask for a password, token or code in chat. Use plain words only:
   no internal terms (skill, agent, background task, unattended, stage names).
3. **Record the target after a yes to the authorization question.** Write
   `specs/<target>.target.ts` as the `explorer` agent's Stage 0 describes
   (`.agents/agents/explorer.md`, schema `types/schemas/target.schema.ts`), with
   `originConfirmedOn` set to today only now. If the app has a username and
   password form and the tests will sign in, record `auth: { method: 'form' }` with
   `loginPath`, `usernameEnv` and `passwordEnv` (e.g. `MYAPP_USERNAME`,
   `MYAPP_PASSWORD`). Use `method: 'none'` only for guest, SSO or one-time codes;
   for those, add a `constraints` line saying the app needs the session in
   the session file (step 4).
4. **Login.** Guest: skip. The session file path is owned by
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
   read that file or `.env`. Credentials and other private values (a password, the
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
   rules" there). A logged-in spec sets
   `test.use({ storageState: await sessionFileFor() })` (from `helpers/session.helper.ts`) and is not named
   `*.authenticated.spec.ts`: the UI config reserves that suffix for a different
   project. Test data: ask what may be created, use unique values, and say so when
   cleanup is not possible. Never put a password in a spec or a report. A spec that signs in with
   credentials from the environment calls `secretSafe(test, target)` (from
   `helpers/secret.helper.ts`) so it records no trace. Assert every
   part of the approved expected results; do not drop one silently. When the target
   file names `usernameEnv` and the app shows who is signed in, assert the exact value
   read from that environment variable, never only its shape (such as "looks like an
   email"), with `secretSafe` where it applies. If the app
   shows something else (a display name), say so and agree what to assert. Before the first run, follow
   "Before the first run" in the `test-spec` skill (every locator resolved on the live
   page; text assertions tolerate whitespace).
8. **Run**: format and check (`AGENTS.md`, Commands), then only that folder, Chromium
   only, with `TARGET` set in the environment:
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

The 3-5 test limit applies to the quick first pass only. When the user says "go" (or any clear sign-off) to the
deeper pass, work on one area at a time, taking the highest-priority row of the plan's
coverage map that is not `Tested`: run the `explore`, `scenarios` and `test-spec`
skills for that area only. Tell the user in plain words what the pass checks (`docs/USING.md`, "What a deeper pass checks"),
then show the risk list for the area and ask for one yes before any scenario becomes a test. The pass is done when the Done
criteria of those stages say so (their skill and agent files own them); the stage
Confidence Log entries and the coverage map must agree, as `npm run docs:check` checks.

## Done / stop conditions

**Done when**: the user said yes to the expected results, 3-5 tests by default (up to
10 after that yes) ran against the real app with the result quoted, the report is
open, and the user was offered add, change and delete.
**Stop and ask when**: the user is not allowed to test the app or has not said;
the app needs SSO or a one-time code for an unattended run (say that this is not
supported); the app cannot be reached; or an expected result cannot be taken from
the live app. Report the specific blocker; never invent an outcome.
