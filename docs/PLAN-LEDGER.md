# Agreed Scope and Verification Ledger

Updated: 2026-12-04.

Progress against `docs/PLAN-V2.md`: one summary per phase, struck through only once verified. If this file and reality disagree, the file is wrong. The full text before the 2026-12-04 trim is in git at `8483e2f`.

## v1 (shipped plan, in git history): complete, with open items

Foundations, the lean agentic workflow (`3c35388`, `7186750`), evals, visual regression (verified on PR #5) and database-testing scoping.

- [ ] **Open**: `.mcp.json`/`.agents/mcp_config.json`/`.codex/config.toml` still hardcode the Sauce Demo/BillPay origins in `--allowed-origins` - a real agnosticism gap (`docs/INTENT.md` §2). Stage 0 Intake now says to add a new target's origin there by hand; no mechanical check yet that this list matches `REGISTRY.md`. Folded into Phase 3 below.
- [ ] **Open**: the confidence rubric itself is not mechanically enforced - nothing verifies a stage actually reported it, or that the gate (`Confidence >= 8` and `Unknowns: none`) was honestly met. Folded into Phase 3 below.
- [ ] **Open, not done today**: framework self-tests for the docs checker (`check-docs.ts`) itself are not persisted as an automated eval, unlike the guardrail checker's. Each new check above (`checkConfidenceBlocks`, `checkAllowedOrigins`) was manually verified during this session to catch an injected failure and then restored - real evidence it works today, but not a standing regression test the way `check-rules.eval.ts` is. `check-docs.ts`'s functions read hardcoded relative paths directly rather than taking an injectable base directory, which would need a small refactor first to test cleanly - deferred rather than rushed.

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
- [ ] **L3-01: partial.** The explorer wrote `specs/billpay.target.ts` and listed unknowns, but did not ask for origin confirmation itself; the owner's confirmation was relayed to it. Its confidence was 6. The scope and constraints are a draft.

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
- [ ] L2-10: held until the Phase 5 fresh-target Intake proof. It requires the second target to be a fresh app Intake has not seen, and the TodoMVC Intake did not reach the app. Shown so far in run 47427819391: same runner on three targets: `baseline (todomvc)`: `API checks: not run: no api surface declared`; `baseline (billpay)`: `UI checks: not run: no ui surface declared`.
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

## v2 Phase 4a: deterministic checks (uncommitted, not Done)

- [ ] L1-03, L1-05, L1-10, L1-11, L3-03, L3-08, L3-09: shown locally on 2026-12-04, CI pending. `docs:eval`: `tests 66`, `pass 66`; `eval:scenarios`: `tests 22`, `pass 22`; target name in `AGENTS.md`: `AGENTS.md: names a specific target ("sauce demo")`.
- Limits (L3-09 wording approved by the owner, 2026-12-04): `docs:check` verifies a linked spec or a stated reason, and that the spec exists, names the scenario and is not skipped; CI shows it passes; a human judges scope. The scenario eval checks structure only; dimension and tour names are compared only in the explorer lists.
- Size, product code 2,070 to 2,217 (+147), eval code 562 to 696 (+134), total 2,632 to 2,913 (+281), accepted by the owner (cap line in `docs/PLAN-V2.md`).
- Mutation check: 47 rules, all caught (each disabled in turn fails a `docs:eval` case); the full table goes in the PR description.

## v2 Phase 4b: healer, skill first (uncommitted, not Done)

- [ ] L1-06, L3-04 to L3-07: shown locally on 2026-12-04, CI pending. `eval:testcases`: `pass 20`; `eval:heal`: `pass 31`; `All 40 guardrail eval cases passed.`; 35 of 35 disabled rules fail a case.
- L3-05: verifier on a seeded bad diff: Changes requested; with no dependencies: `eslint: command not found`.
- Healer rerun on the final skill (2026-12-04): FIX (6 passed on repeat, others 17 passed), FLAG, ASK; Firefox could not launch.
- L3-06: confirmed origin with a `page.route` `connectionrefused` fault: stopped on `net::ERR_CONNECTION_REFUSED`, no findings. Credential variables unset: stopped, did not use the passwords shown on the page. Both Confidence 1 with Unknowns.
- L3-07: **Pass with a stated limit** (owner, 2026-12-04). Healer on three seeded failures: FIX, FLAG, ASK. `check-rules` rejects timer sleeps, added retries and `test.fixme`; `heal:verify` rejects a changed `expect()` or schema without authority, an added `test.fail()` or retries, and a config edit. The limit: outside the heal flow `npm run check` accepts a weakened assertion (tracker in `docs/PLAN-V2.md`).
- Limits: `heal:verify` runs only when invoked. It reads uncommitted changes only, so a committed edit is not seen; a changed expected value on its own line or in test data is not seen; it checks that quotes exist, not that they support the decision or that the stated runs happened. `npm run check` does not reject a weakened assertion or schema, an added `test.fail()`, retries set in config, lengthened timeouts or an app bug fixed in a test. The sleep rule misses a timer with its own block. The test-case eval bans words such as `invalid`, so it can reject a legitimate negative case. L1-06 is shown by real runs, not a mechanical check (owner-approved, 2026-12-04).
- Size: product code +83, eval code +104, total +187, accepted by the owner (cap line in `docs/PLAN-V2.md`).
