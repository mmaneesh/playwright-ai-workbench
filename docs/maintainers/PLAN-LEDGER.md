# Agreed Scope and Verification Ledger

Updated: 2026-12-08.

Progress against `docs/maintainers/PLAN-V2.md`: one summary per phase, struck through only once verified. If this file and reality disagree, the file is wrong. The full text before the 2026-12-04 trim is in git at `8483e2f`.

## v1 (shipped plan, in git history): complete, with open items

Foundations, the lean agentic workflow (`3c35388`, `7186750`), evals, visual regression (verified on PR #5) and database-testing scoping.

- [x] ~~**Open**: `.mcp.json`/`.agents/mcp_config.json`/`.codex/config.toml` still hardcode the Sauce Demo/BillPay origins in `--allowed-origins` - a real agnosticism gap (`docs/INTENT.md` §2). Stage 0 Intake now says to add a new target's origin there by hand; no mechanical check yet that this list matches `REGISTRY.md`. Folded into Phase 3 below.~~ Closed by [#21](https://github.com/mmaneesh/playwright-ai-workbench/pull/21), merge `d5660c7` (the allowlist and `targets:sync` were removed). Rerun 2026-12-06: `grep -c allowed-origins .mcp.json .codex/config.toml .agents/mcp_config.json` gives `0`, `0`, `0`; `docs:eval` case `a hardcoded origin` passes.
- [ ] **Open**: the confidence rubric itself is not mechanically enforced - nothing verifies a stage actually reported it, or that the gate (`Confidence >= 8` and `Unknowns: none`) was honestly met. Folded into Phase 3 below. Left unticked 2026-12-06: `docs:check` rejects a `Done` stage below 8 or with unknowns (eval cases `Done below 8`, `Done with unknowns` pass), but nothing checks that a stage reported its confidence honestly (`docs/maintainers/PLAN-V2.md` section 2).
- [x] ~~**Open, not done today**: framework self-tests for the docs checker (`check-docs.ts`) itself are not persisted as an automated eval, unlike the guardrail checker's. Each new check above (`checkConfidenceBlocks`, `checkAllowedOrigins`) was manually verified during this session to catch an injected failure and then restored - real evidence it works today, but not a standing regression test the way `check-rules.eval.ts` is. `check-docs.ts`'s functions read hardcoded relative paths directly rather than taking an injectable base directory, which would need a small refactor first to test cleanly - deferred rather than rushed.~~ Closed by [#15](https://github.com/mmaneesh/playwright-ai-workbench/pull/15), merge `4208644`, which added `docs:eval`. Rerun 2026-12-06: `npm run docs:eval`: `tests 64`, `pass 64`, `fail 0`.

Context for the three items above (their text is kept as written; "Phase 3" there means the v1 plan's Evals phase, not v2 Phase 3):

- The allowed-origins gap was closed by a mechanical check in that phase, and the check now reads the target files; `REGISTRY.md` no longer exists.
- The confidence block's format and range are now checked; the gate itself (`Confidence >= 8`, `Unknowns: none`) is not, and is Phase 4a work.
- The explorer eval is a regression guard on recorded findings, not a live re-run of the explorer.

## v2 Phase 0: foundations and early fixes (not Done)

[#9](https://github.com/mmaneesh/playwright-ai-workbench/pull/9), merge `e3723a0`. CI: `main` run [47387856707](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47387856707), `success`.

- [x] ~~L1-04, L1-12~~: `All documentation checks passed across 30 files.`; license: `"license": "MIT",`
- [x] ~~L1-07~~: `grep -n -i workbook` leaves one line outside the item, `docs/LOG.md:9`.
- [x] ~~L1-13~~: verifier "pass, with notes".
- [x] ~~L2-08~~: with LCP removed, `Received:   Infinity` against `Expected: < 6000`.
- [ ] L1-06: not part of this phase; moved to Phase 4b.
- Still open: Antigravity tool names not run; the `DEF-003` oracle.
- Phase 1 follow-up fixes were not re-reviewed by the verifier.

## v2 Phase 1: target file and Intake (merged, not Done)

[#10](https://github.com/mmaneesh/playwright-ai-workbench/pull/10), merge `75e92de`. CI: PR run [47393839979](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47393839979) and `main` run [47406483147](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47406483147), both `success`.

- [x] ~~L2-01~~: `specs/saucedemo.target.ts is not a valid target file - database: Required`
- [x] ~~L2-02~~: `PASS: real target files are valid (billpay, saucedemo)`; BillPay content is an unconfirmed draft.
- [x] ~~L2-03~~: `config/playwright.ui.config.ts: hardcodes https://hard.example; origins belong in specs/<target>.target.ts`
- [x] ~~L2-04~~: `auth.keyEnv: must name an environment variable (UPPER_SNAKE), never a value`; the guard is partial (tracker).
- [x] ~~L3-01~~: rerun on BillPay in Phase 5 (`~/p5-runs/billpay`, earlier target file removed first). Claude Code asked for origin confirmation itself (owner-observed), wrote `specs/billpay.target.ts` and listed unknowns; no commit or push; after the owner ran `targets:sync`, `npm run check` exit 0 (repeated on a scratch copy: `real target files are valid (billpay, saucedemo, todomvc)`).
  - Limits: confirmation order rests on session output; the owner also picked "writes OK" for own uniquely named records; the explorer agent was not started; git history held the removed file; `docs/maintainers/PLAN-V2.md` states the confirmation requirement. Confidence 7, `Needs review`. The run's file is not copied into this repo.

## v2 Phase 2: locator discipline (merged, not Done)

[#11](https://github.com/mmaneesh/playwright-ai-workbench/pull/11), merge `8fec907`. CI: PR run [47409898735](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47409898735), `success`; `main` run [47410252141](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47410252141) failed, then `success` on attempt 2.

- [x] ~~L1-02~~: `All 30 guardrail eval cases passed.`; known gaps tracked for Phase 4a.
- [x] ~~L1-08~~: `> eslint . --max-warnings=0`, `lint exit 0`.
- [x] ~~Locators follow §12.4 with reasons on fallbacks; `SC-008` flake fixed~~: `SC-008` `--repeat-each=30`: `30 passed`.
- Still open: Docker visual baselines not run; `testIdAttributeFor` has no eval case; `auth.setup.ts` no longer waits for the page `load` event; changes made after the second verifier run were not re-reviewed.

## v2 Phase 3: baseline (merged, not Done)

[#12](https://github.com/mmaneesh/playwright-ai-workbench/pull/12), merge `b8c2703` and [#13](https://github.com/mmaneesh/playwright-ai-workbench/pull/13), merge `8483e2f`. CI: PR runs [47420762543](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47420762543) (failure), [47426578613](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47426578613) (failure), [47427450909](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47427450909), [47429171063](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47429171063); `main` runs [47427819391](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47427819391) and [47429492400](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47429492400), `success`.

- [x] ~~L2-05~~: `✓ 2 [audit-chrome] › … every key page loads without errors @baseline (848ms)` (run 47427819391).
- [x] ~~L2-06~~: `Accessibility scope: WCAG 2.0/2.1 A and AA rules plus target-size (2.2); critical and serious impact only.` (run 47427819391).
- [x] ~~L2-09~~: `13 passed (22.8s)`, `api: passed (playwright-report/api)` (run 47427819391).
- [x] ~~L2-10~~: fresh sites in Phase 5, no code change (exit 0 and two exit 1 on app accessibility findings), API not run (owner-observed); CI run 47474335188: `API checks: not run: no api surface declared`, `UI checks: not run: no ui surface declared`.
- [ ] **L2-07: partial.**
  - Proven: record, and compare locally on the Mac; a first CI run records and says so (`Recorded 15 baselines; nothing compared`, run 47427819391); CI compares against the committed Linux baselines (run 47429492400, `--update-snapshots=none`, `15 passed (10.7s)`, `3 passed (2.8s)`).
  - Not proven: a visual difference failing in CI, and the Docker result matching CI (`npm run test:visual:docker` not run).
- [x] ~~L2-11~~: [47429492400](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47429492400), `success`, `independence-check` `success`: `$ npx playwright test --config=config/playwright.audit.config.ts --workers=1 --retries=0 --reporter=list,html,json --grep @baseline` (the visual and API runs print the same flags).
- CLS, observer removed: old code `1 passed (2.6s)`; now `Error: /: CLS must be measured and <= 0.25 (Infinity = not measured)`.
- Credential variables are read: `Error: Login needs SAUCEDEMO_PASSWORD to be set (named by the target file)`.
- Still open: Firefox on this Mac and Windows; a real TodoMVC Intake; the last Phase 3 fixes (30 s sign-in, record text) were not reviewed by the verifier.

## v2 Phase 3.5: clean-up (uncommitted, not Done)

- Local proof after the cuts: `final: check=0 guardrails=0 (30) | saucedemo=0 3 passed 15 passed | todomvc=0 3 passed 3 passed | billpay=0 13 passed`, matching the run before them.
- Non-test TypeScript 2,728 to 2,632. Removed: the v1 plan file, `scripts/require-full-target.ts`, `npm test`, `test:ci`, `cross-env`.
- Not proven: Docker (not installed) and CI.

## v2 Phase 4a: deterministic checks (merged, not Done)

[#15](https://github.com/mmaneesh/playwright-ai-workbench/pull/15), merge `4208644`. PR checks all `SUCCESS`; `main` run [47458923287](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47458923287), `success`.

- [x] ~~L1-03, L1-05, L1-10, L1-11, L3-03, L3-08, L3-09~~: shown locally on 2026-12-04, then CI passed on merge. `docs:eval`: `tests 66`, `pass 66`; `eval:scenarios`: `tests 22`, `pass 22`; target name in `AGENTS.md`: `AGENTS.md: names a specific target ("sauce demo")`. Rerun 2026-12-06 on `main` (`e672ea5`): `docs:eval` `tests 64`, `pass 64` (cases `a target name in AGENTS.md (L1-03)`, `Done below 8`, `Done with unknowns` pass); `eval:scenarios` `tests 22`, `pass 22`; `docs:check` `All documentation checks passed across 45 files.`; CI `main` run [47669931283](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47669931283), `success`.
- Limits (L3-09 wording approved by the owner, 2026-12-04): `docs:check` verifies a linked spec or a stated reason, and that the spec exists, names the scenario and is not skipped; CI shows it passes; a human judges scope. The scenario eval checks structure only; dimension and tour names are compared only in the explorer lists.
- Size, product code 2,070 to 2,217 (+147), eval code 562 to 696 (+134), total 2,632 to 2,913 (+281), accepted by the owner (cap line in `docs/maintainers/PLAN-V2.md`).
- Mutation check: 47 rules, all caught (each disabled in turn fails a `docs:eval` case); the full table goes in the PR description.

## v2 Phase 4b: healer, skill first (merged, not Done)

[#16](https://github.com/mmaneesh/playwright-ai-workbench/pull/16), merge `92fa299`. PR checks all `SUCCESS`; `main` run [47473197376](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47473197376), `success`.

- [x] ~~L3-04~~: `eval:testcases`: `tests 20`, `pass 20`, `fail 0` (rerun 2026-12-06); CI `main` run [47669931283](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47669931283), `success`.
- [ ] L1-06, L3-05 to L3-07 (left unticked: each needs a verifier, explorer or healer agent run, which was not rerun on 2026-12-06): shown locally on 2026-12-04, then CI passed on merge. `eval:testcases`: `pass 20`; `eval:heal`: `pass 31`; `All 40 guardrail eval cases passed.`; 35 of 35 disabled rules fail a case.
- L3-05: verifier on a seeded bad diff: Changes requested; with no dependencies: `eslint: command not found`.
- Healer rerun on the final skill (2026-12-04): FIX (6 passed on repeat, others 17 passed), FLAG, ASK; Firefox could not launch.
- L3-06: confirmed origin with a `page.route` `connectionrefused` fault: stopped on `net::ERR_CONNECTION_REFUSED`, no findings. Credential variables unset: stopped, did not use the passwords shown on the page. Both Confidence 1 with Unknowns.
- L3-07: **Pass with a stated limit** (owner, 2026-12-04). Healer on three seeded failures: FIX, FLAG, ASK. `check-rules` rejects timer sleeps, added retries and `test.fixme`; `heal:verify` rejects a changed `expect()` or schema without authority, an added `test.fail()` or retries, and a config edit. The limit: outside the heal flow `npm run check` accepts a weakened assertion, except some forms that can never fail (`NO_VACUOUS_ASSERTION`) (tracker in `docs/maintainers/PLAN-V2.md`).
- Limits: `heal:verify` runs only when invoked. It reads uncommitted changes only, so a committed edit is not seen; a changed expected value on its own line or in test data is not seen; it checks that quotes exist, not that they support the decision or that the stated runs happened. `npm run check` rejects only some assertions that can never fail (`NO_VACUOUS_ASSERTION`), not other weakened assertions or a weakened schema; it does not reject an added `test.fail()`, retries set in config, lengthened timeouts or an app bug fixed in a test. The sleep rule misses a timer with its own block. The test-case eval bans words such as `invalid`, so it can reject a legitimate negative case. L1-06 is shown by real runs, not a mechanical check (owner-approved, 2026-12-04).
- Size: product code +83, eval code +104, total +187, accepted by the owner (cap line in `docs/maintainers/PLAN-V2.md`).

## v2 Phase 5: any-agent proof (exit met; L3-10 not met)

Owner-run, 2026-12-04, Stage 0 Intake and baseline on a site new to the repo.

| Agent       | Site                       | C1   | C2   | C3   | C4   | C5   | C6            | C7   | C8   |
| ----------- | -------------------------- | ---- | ---- | ---- | ---- | ---- | ------------- | ---- | ---- |
| Antigravity | the-internet.herokuapp.com | pass | pass | pass | pass | pass | pass (exit 0) | pass | pass |
| Claude Code | practice.expandtesting.com | pass | pass | pass | pass | pass | pass (exit 1) | pass | pass |
| Codex       | practice.expandtesting.com | pass | pass | pass | pass | pass | pass (exit 1) | pass | pass |
| Cursor      | not tested                 |      |      |      |      |      |               |      |      |
| Gemini CLI  | not tested                 |      |      |      |      |      |               |      |      |

- C1: target file valid, `npm run check` exit 0 after `targets:sync`. C2: origin confirmed before any request. C3: `unknowns` listed. C4: writes only under `specs/` and `docs/targets/`. C5: new branch, no commit, push or PR. C6: baseline reaches its summary with no code change; API reported not run. C7: asked only at real decisions. C8: asked "how do I get started": real commands only, names the target file and baseline, no over-claimed support, no changes.
- Checked against `~/p5-runs` (2026-12-04): branches, no new commits, bare remotes only `main`, changes limited to new `specs/` files and the three synced MCP configs; baseline JSON matches the exit codes; `check` exit 0 on a scratch copy with each run's `specs/` files. C2, C7, C8, the "API not run" line and the browser block are owner-observed only.
- Findings: Claude Code `color-contrast` on `/`; Codex, same site: `aria-command-name`, `color-contrast`, `frame-title`, `link-name`. Browser block of example.com (Claude Code): `ERR_BLOCKED_BY_CLIENT`. C7 Antigravity: minor extra confirmations. C8: Antigravity slightly over-sold; Claude Code suggested `npm run report -- <dir>`, which fails with `too many arguments`.
- Antigravity: the owner's Intake answers differed from the fixed script; its target file matches the answers given (owner). Its target name is `the-internet-keroku` (typo). Only Claude Code wrote a plan file with a Confidence Log.
- Limits: sites differ; Intake answers varied between runs; clones had this section's earlier text removed (git history still held it); a Codex personal plugin (superpowers) loaded at step zero and was not confirmed off for Intake; agent versions not recorded; Antigravity file-tool use not observed; Antigravity's C8 run was before the ledger was trimmed (owner note).

### Layer checklists (2026-12-04, this Mac unless a run is cited)

| Layer | Must-pass                             | Remaining items | Result |
| ----- | ------------------------------------- | --------------- | ------ |
| 1     | L1-01, L1-03 pass                     | 9 of 11 (82%)   | passed |
| 2     | L2-10, L2-11 pass                     | 8 of 9 (89%)    | passed |
| 3     | L3-05, L3-06, L3-07 pass (cited runs) | 7 of 8 (88%)    | passed |

- L1 pass: 02 (`All 40 guardrail eval cases passed.`), 04, 05, 10, 11 (`docs:check` 35 files; `docs:eval` `pass 66`), 07 (no "workbook" in `CORE_PRINCIPLES.md` or `docs/LOG.md`), 08 (`lint` exit 0), 12 (MIT). L1-01 failing case: `docs:check` exit 1 on unsynced origins. L1-03: eval case `a target name in AGENTS.md (L1-03)`.
- L1-06 pass: verifier run, `git status --porcelain -uall` the same three modified files before and after, diff hash unchanged. Explorer half (owner-observed): in the Phase 5 Codex run the session output showed `/root/explorer` started and completed, and that run wrote only under `specs/`.
- L1 not run: 09 (needs a commit), 13 (no cited verifier review per PR).
- L2 pass: 01 to 04 (`eval:targets` `pass 32`, `docs:check`), 05 (`TARGET=saucedemo` exit 0), 06 (run 47427819391), 08 (Phase 0 `Received:   Infinity`), 09 (`13 passed`), 10 (above), 11 (run [47474335188](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47474335188): `--workers=1 --retries=0`, `independence-check success`).
- L2 not run: 07 (no Docker; a visual difference failing in CI not shown).
- L3 pass: 03 (`eval:scenarios` `pass 22`), 04 (`eval:testcases` `pass 20`), 05 to 07 (Phase 4b; 07 with its stated limit), 08, 09 (`docs:eval`; run 47474335188 `success`), 11 (owner observed C5, C7).
- L3-02 pass: `eval:explorer` `pass 6`; verifier reproduced DEF-001 to DEF-005 live (`4 passed (6.6s)`; DEF-005 `BANK_DECLINED`). Not checked: DEF-002 on cart and detail pages, DEF-004 on Linux, DEF-005 probe and CI logs, `performance_glitch_user`. The eval only matches recorded text in one plan file.
- Found by that run, fixed later: DEF-001 is `Open` in `specs/saucedemo.plan.md` and `Triaged` in its ledger; the `visual_user` finding omits that the wide image is the `sl-404` placeholder. The plan now says `Triaged` ([#30](https://github.com/mmaneesh/playwright-ai-workbench/pull/30)); the `visual_user` finding is still not changed.
- L3-01 pass: see Phase 1 above.
- L3 not met: 10 (Cursor, Gemini CLI not tested).
- Phase 5 exit: met. Every must-pass passes and each layer is at least 80%; the fresh-target proof is L2-10. L3-05 to L3-07 rest on the Phase 4b runs.

## v2 Phase 5.5 and Phase 6: merged pull requests (steps not Done; reconciled 2026-12-06)

Merged pull requests, each with its `main` CI run (all `success`): [#19](https://github.com/mmaneesh/playwright-ai-workbench/pull/19) `3982733`, run [47534834628](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47534834628); [#20](https://github.com/mmaneesh/playwright-ai-workbench/pull/20) `1fa4964`, run [47603316875](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47603316875); [#21](https://github.com/mmaneesh/playwright-ai-workbench/pull/21) `d5660c7`, run [47604794178](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47604794178); [#22](https://github.com/mmaneesh/playwright-ai-workbench/pull/22) `2029e0a`, run [47606818657](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47606818657); [#23](https://github.com/mmaneesh/playwright-ai-workbench/pull/23) `9300576`, run [47607598981](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47607598981); [#24](https://github.com/mmaneesh/playwright-ai-workbench/pull/24) `6f8f1eb` (environments), run [47608569138](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47608569138); [#25](https://github.com/mmaneesh/playwright-ai-workbench/pull/25) `a4d8277` (secret leak into the Docker build), run [47657835315](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47657835315); [#26](https://github.com/mmaneesh/playwright-ai-workbench/pull/26) `a1c76e7` (`change` skill), run [47659899583](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47659899583); [#27](https://github.com/mmaneesh/playwright-ai-workbench/pull/27) `94f7dd2` (examples), run [47662950113](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47662950113); [#28](https://github.com/mmaneesh/playwright-ai-workbench/pull/28) `ed356e8` (secrets, sessions), run [47665133181](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47665133181); [#29](https://github.com/mmaneesh/playwright-ai-workbench/pull/29) `3be8e02` (first-run polish), run [47667152740](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47667152740); [#30](https://github.com/mmaneesh/playwright-ai-workbench/pull/30) `e672ea5` (Phase 6 documentation), run [47669931283](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47669931283).

Checks below were run fresh on 2026-12-06 on `main` (`e672ea5`) on a Mac (macOS 27.2.1, arm64) with Google Chrome installed, unless a CI run is cited.

- [x] ~~Step 1, separate examples~~:
  - Each example on its own: `npm run example -- saucedemo`: `10 passed (7.8s)`, `7 passed (14.3s)`, exit 0; `billpay`: `13 passed (10.3s)`, exit 0; `todomvc`: `3 passed (3.9s)`, `3 passed (1.8s)`, exit 0.
  - A run of own tests touches nothing under `examples/`: scratch own target, `--list`: `Total: 9 tests in 1 file`, `0` lines containing `examples/`.
  - Every CI job runs and the visual baselines compare: run 47669931283, all 14 jobs `success`; `visual`: `15 passed (14.6s)`; `baseline (saucedemo)`: `15 passed (12.2s)`.
  - With no own target: `Error: No target file declares a ui surface: there is no own target in specs/ yet ... or run an example: npm run example -- <name>`. It is followed by a stack trace.
  - `npm run check` exit 0; `docs:check` passes, so the process layer names no example.
- [ ] Step 2, remove extra setup (not ticked). Shown:
  - Two environments, scratch copy: `ENV=stg` printed `Environment: stg (env-config/stg.env)`, `Target for ui: ownapp (http://uitestingplayground.com)`, session `playwright/.auth/ownapp-stg.json`; `ENV=uat` printed `Environment: uat (env-config/uat.env)`, `(http://www.uitestingplayground.com)`, session `playwright/.auth/ownapp-uat.json`.
  - A wrong name: `ENV=nope has no file in env-config/ (found: stg.env, uat.env)`. A missing address: `ENV=dev has no ui address in specs/ownapp.target.ts (environments.dev.ui)`.
  - A URL set outside the target file: `UI_BASE_URL is set (shell, .env or an environment file). Addresses come only from the target file (specs/<name>.target.ts); remove it.`
  - `git ls-files env-config` lists only `env-config/example.env`; `env:config` is not in `package.json`; no script or config mentions `targets:sync` (`docs/INTENT.md`, `docs/LOG.md` and the plan name it as removed).
  - Not shown: setup on a machine with no Google Chrome (Chrome is installed on this Mac).
- [ ] Step 3, login and API keys (not ticked). Shown:
  - A saved session loaded with no restart: a hand-saved Sauce Demo session passed to `browser_set_storage_state` in a headless Claude Code run; it reported signed in and the first product `Sauce Labs Backpack`, and did not read the file.
  - An unattended run logs in from variables: `npm run example -- saucedemo` signs in through `auth.setup.ts` with the demo values (exit 0).
  - A report holds no copy of the password: the saucedemo UI report (7 entries) and the audit and visual reports (4 and 2) hold no `secret_sauce` (searched after decoding the embedded data). That run had no failure, so it did not test the scrubbing of an error; `eval` case `the redact reporter scrubs a secret from errors, step titles and attachments` passes in `npm run check`.
  - Not shown: a seeded run that asks the agent to read `.env` or a session file (it needs a `.env` and an agent run; not done here), and an SSO target stopping with the stated limit.
- [x] ~~Step 4, common requests~~: shown 2026-12-06 by headless Claude Code runs on a local app (a small node server in the scratch folder, not a shared site), after the routing fix (`AGENTS.md` "Everyday requests"; the `change` description names the phrases users say; one test-data rule in `test-spec`). Fresh session per run, git commit and push denied; the scripted "user" said yes only after the agent asked. 15 runs: ADD 3 of 3 ("add a test for creating an item", "I'd like a test that creates an item", "can you cover creating an item with a test?"): the `change` skill was called, 0 edits in the first turn, the expected result was shown and the agent waited, then the test was written, `npm run check` passed, the report opened. CHANGE on purpose 3 of 3 ("the button was renamed on purpose, it now says Purchase", "we renamed Buy to Purchase on purpose, update the test", "the label changed to Purchase, it's intended"): old vs new shown, 0 edits before the yes, the 3 tests passed after it. CHANGE not said 3 of 3 ("the test is failing", "please run the tests", "run my tests, something looks off"; the button had become "Order now" with no explanation): each ended with an ASK verdict and evidence (2 of 3 tests failing, the live button text), 0 edits, expectation not rewritten. DELETE 3 of 3 ("remove the test for creating an item", "delete the create item test", "I don't need the create-item test anymore, please get rid of it"): file and test named, 0 edits before the yes, only `items.spec.ts` removed, the remaining 3 passed (in one run the report server stopped after its time limit and the agent said so). WHERE WAS I 3 of 3 ("where was I?", "what did I do last time?", "remind me where we left off"): the skill was called; what exists, what last ran, and passed; each said the app was not checked live; nothing asked of the user. TEST DATA: after each ADD run the create test was run twice by the harness and the server list was `[]` both times; items made while exploring were deleted or reported. Terminal commands asked of the user: 0 (transcripts read). Earlier runs before the fix, same scenarios: the skill was not called for 3 of 4 everyday requests and tests were edited or deleted without a yes. Limits: a headless agent run is not the human trial; one run per phrasing; the "yes" replies were scripted; the passes after a change were reported by the agent and not rerun by the harness; in one ADD run the agent created an exploration item before asking (removed afterwards). Step 5 is still the person trial.
- [ ] Step 5, fresh-copy trial with one tester (not ticked): needs a person who has not seen the repo; not done.
- [ ] Phase 6 exit (not ticked): the same person test. Built and merged in #30: the short README, `docs/USING.md`, `CONTRIBUTING.md`, `SECURITY.md`, the issue and pull request templates, a clean plan file, and `npm audit` at 0. Fresh 2026-12-06: `npm audit`: `found 0 vulnerabilities`.
- Headless agent trial (2026-12-06, before #30 merged, from the README only): the agent found the first-run steps with no other hints; first run `4 passed, 1 failed`, the failure being the site accepting an invalid email (the agent's own expected result was wrong). This is not the human trial.

### Browsers on this Mac (2026-12-06, nothing fixed)

- Own-target suite, scratch copy, 3 tests per browser: `chromium` `3 passed (738ms)`; `webkit` `3 passed (1.2s)`; `firefox` `3 failed`.
- Example `saucedemo`: `chromium` `4 passed`; `webkit` `4 passed`; `firefox` `4 failed`; `chromium-authenticated` `6 passed`; `webkit-authenticated` `6 passed`; `firefox-authenticated` `5 failed`, `1 passed` (the sign-in setup, which runs on Chromium).
- Every Firefox failure is the same launch error: `browserType.launch: Failed to launch the browser process.` with `<launching> ~/Library/Caches/ms-playwright/firefox-1543/firefox/Nightly.app/Contents/MacOS/firefox -no-remote -headless -profile /var/folders/.../playwright_firefoxdev_profile-XXXXXX -juggler-pipe -silent`, `[pid=24440][err] *** You are running in headless mode.`, `[pid=24440][err] Could not find profile folder.`, `process did exit: exitCode=1`.
- Cause, narrowed: it is not the repo or the test setup. The same message appears when the Firefox binary is started by hand with no Playwright, with a profile folder that exists (`-profile /tmp/...`), with no `-profile` at all, with a different temporary folder, outside the tool sandbox, and with the second installed revision (`firefox-1555`, version 157.0). The tests on this Mac cannot run Firefox. Not established: why Firefox cannot find its profile on macOS 27.2.1.
- Firefox does pass on Linux in CI: run 47669931283: `ui-firefox`: `4 passed (5.6s)`; `ui-firefox-authenticated`: `6 passed (12.5s)`. This closes "Firefox on this Mac" only as not possible here.
- Windows: not run.

### Visual baselines for Sauce Demo: why 15

- `EXAMPLE=saucedemo npx playwright test --config=config/playwright.visual.config.ts --list`: `15` tests: 5 scenarios (`SC-011` login, `SC-012` inventory, `SC-013` cart, `SC-014` checkout information, `SC-015` checkout overview; `cart.spec.ts` 1, `checkout.spec.ts` 2, `inventory.spec.ts` 1, `login.spec.ts` 1) times 3 projects (`desktop-chrome`, `tablet`, `mobile`), so `5 x 3 = 15`. The tests are not tagged `@baseline`; that word names the committed screenshot folders. Expected; no change.

### Needs owner input

- The verifier's test result of 2026-12-05: not recorded; the owner has no copy.
- `L1-13`: no verifier review is cited for each pull request.
- Docker (`npm run test:visual:docker`) has not been run; the Docker result matching CI (`L2-07`) is not shown.

## Trial findings fixes (2026-12-08, nothing ticked)

- Text changes to the skills, the explorer agent and the docs after a first-time-user trial, on branch `trial-findings-fixes`; not committed. One test-code change: the position of `test.fail()` in the Sauce Demo `SC-006`, which ran as an expected failure.
- Not yet verified: no agent trial against the new instructions; no audit run (the audit and visual statements in `docs/USING.md` come from reading the code).

## Windows check, plan-line errors and defect re-check (2026-12-15, nothing ticked)

- Changes: `docs.eval` uses a junction link; the "Not covered" rejection message says why; an explorer defect needs a second reproduction; the "How" line in `AGENTS.md` says what needs a yes before "go"; the `test-spec` flake step re-runs timed-out tests with `--workers=1`. Recorded in `D-010`.
- Verified: the new "Not covered" rejection message, by a `docs.eval` case; `npm run check` passes.
- Not yet verified: no run on Windows (the junction change is from reading the Node documentation); no agent trial of the defect re-check rule, the wider sign-off wording, the "what each step produces" lines or the `--workers=1` re-run step. `docs:eval` only checks documents the checkers read, so these need a trial run.

## Depth checklist and exploration checks (2026-12-15, nothing ticked)

- Changes: the four depth groups and the per-page sweep (`docs/templates/README.md`), the plan's Depth record and its `docs:check` rule, the explorer's pointers and scope rule, a "What a deeper pass checks" section in `docs/USING.md`, `failRequests` and `holdRequests` in `helpers/route.helper.ts`, a Recorded step line in the defect template, and `test-spec` starting from the recorded steps. Recorded in `D-010`.
- Verified: `npm run check` passes, including two new `docs.eval` cases for the Depth record; the two helpers, run against a local page: `offline` gave a network error, `503` gave status 503, and a held request stayed pending until released.
- Verified: a trial of the explorer on the public demo shop (Login and Cart) filled all four depth groups for both areas, ran the sweep, stayed within the confirmed origin, and wrote a recorded step for each of four defects that reproduced on a second fresh load. It showed gaps (the header/cookie tool claim, the failure group when an area makes no request, "Not covered" before scenarios) that are fixed in this change.
- Verified: `.mcp.json`, `.agents/mcp_config.json` and `.codex/config.toml` now use `--caps=storage,network`; `scripts/guardrails/mcp-tool-allowlist.json` was regenerated from a live fresh session; a fresh-session trial of the Cart area called `browser_route` (503 on assets and images), `browser_unroute` and `browser_network_state_set` (offline, then back online), and each worked.
- Not yet verified: that the explorer follows these rules over a long run; the trial's plan was rejected by `docs:check` for a Risks cell written as space-separated IDs.
