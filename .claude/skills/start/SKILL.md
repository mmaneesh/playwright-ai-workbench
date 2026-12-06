---
name: start
description: First-time journey for "how do I get started?" and similar. Installs what is missing, asks plain questions in one message, handles login, explores briefly, agrees expected results in plain words, then writes 3-5 web UI tests, runs them and opens the report.
---

# /start: first-time journey (web UI)

`docs/INTENT.md` §1 owns the journey; this file only sequences it. The user types
no terminal commands: run every command yourself. Do not commit, push or open a
pull request. A human decides what merges.

**Web UI only.** If the request is an API or a database, say that this slice
covers web UI only, and offer the `explore` skill for deeper work.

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
   later, the session expired: ask the user to sign in again the same way. Never
   read that file or `.env`. Credentials and other private values (a password, the
   signed-in user's name) always come from `.env`: never offer to type one into a
   test file, and never claim a file is free of a value unless you searched for it.
   **`.env` handling:** variable names are exactly the ones the target file names
   (`usernameEnv`, `passwordEnv`), uppercase with underscores only. Add another
   variable only if a test really reads it. If `.env` does not exist, create it
   with those names blank and open it in the user's editor; if it exists, never
   overwrite it, and say which lines to add. Say exactly which value goes on which
   line. A saved session carries cookies and localStorage, not sessionStorage. SSO
   and one-time codes work for exploration only.
5. **Short exploration** of the chosen part only, with the explorer's rules
   (inspect the live app, never guess a locator). Anything created in the app while
   exploring is listed in the plan and removed, or the plan and the user are told why
   it could not be. It is not the full Stage 1
   checklist: record that in `specs/<target>.plan.md` and in its Confidence Log
   (format in `specs/TEMPLATE.md`), with what was not explored under Unknowns.
6. **Expected results in plain words**: 3-5 short statements of what the user
   should see, each taken from the live app. Any statement that something does or
   does not happen (for example "no confirmation appears") is checked first by doing
   the action on the live app and looking at the result; looking at the page
   without acting is not a check. A claim that cannot be checked is shown as "not
   checked" in plain words, never asserted. Say before writing anything that
   cannot be asserted. Show them and wait for a yes. Write no test before it;
   apply any changes the user asks for and ask again.
7. **Write 3-5 UI tests** with the `test-spec` skill (`CORE_PRINCIPLES.md` owns the
   rules) in `tests/ui/<target>/`. A logged-in spec sets
   `test.use({ storageState: await sessionFileFor() })` (from `helpers/session.helper.ts`) and is not named
   `*.authenticated.spec.ts`: the UI config reserves that suffix for a different
   project. Test data: ask what may be created, use unique values, and say so when
   cleanup is not possible. Never put a password in a spec or a report. A spec that signs in with
   credentials from the environment calls `secretSafe(test, target)` (from
   `helpers/secret.helper.ts`) so it records no trace. Assert every
   part of the approved expected results (e.g. the signed-in user's name, read from
   the environment); do not drop one silently. Before the first run, follow
   "Before the first run" in the `test-spec` skill (every locator resolved on the live
   page; text assertions tolerate whitespace).
8. **Run** `npm run check`, then only that folder, Chromium only, with `TARGET`
   set in the environment:
   `npx playwright test --config=config/playwright.ui.config.ts --project=chromium tests/ui/<target>/`.
   Quote the real result. A failing test is reported in plain words, never loosened.
9. **Open the report** without blocking, on a free port (a report from an earlier
   run may still be using the usual one, which fails with "address already in
   use"): start `npx playwright show-report --port 0 playwright-report/ui` in the
   background, read the address it prints (it can differ from run to run), open that
   address in the user's browser (`open` on macOS, `xdg-open` on Linux, `start` on
   Windows), and give the user that same address.
10. **Say what is done and what is next.** Changing or deleting tests is not part
    of this slice; say so if asked.

## Done / stop conditions

**Done when**: the user said yes to the expected results, 3-5 tests ran against
the real app with the result quoted, and the report is open.
**Stop and ask when**: the user is not allowed to test the app or has not said;
the app needs SSO or a one-time code for an unattended run (say that this is not
supported); the app cannot be reached; or an expected result cannot be taken from
the live app. Report the specific blocker; never invent an outcome.
