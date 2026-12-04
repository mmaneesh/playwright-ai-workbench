# Agreed Scope and Verification Ledger

Updated: 2026-12-04.

This is the single place to check what's actually done versus pending -
`docs/PLAN.md` records the agreed _plan_, this file tracks _progress against it_
with a checkbox per concrete item, struck through only once verified, never
on intent alone. If this file and reality disagree, this file is wrong and
gets fixed, not reality.

TestDino Demo Store was removed as a target on 2026-10-29 (all files, config
and doc references deleted or repointed) in favor of Sauce Demo. Entries below
that reference TestDino describe work that happened and is retained for
history, per `D-007`; they are not current state.

---

## Target Applications Registry

Moved to `REGISTRY.md`, which also doubles
as the keyword list `npm run docs:check` greps the process layer against
(`docs/INTENT.md` §2) - one file, one owner, mechanically checked.

---

## `docs/PLAN.md` Phase 1 — Foundations (Verified, complete)

- [x] ~~Authoritative blueprint: `CORE_PRINCIPLES.md` covering Commands, Code Standards, Guardrails, Folder Structure, Naming Conventions, Workflow & Approvals.~~
- [x] ~~Signal-only orchestrators: tabular `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`.~~
- [x] ~~4 independent suite configs: `playwright.ui/api/visual/audit.config.ts`.~~ Verified: discovery clean across all 4.
- [x] ~~Atomic env switcher `npm run env:config -- <env>`.~~ Verified: copies cleanly to `.env`.
- [x] ~~Guardrail checker `scripts/guardrails/check-rules.ts`.~~ Verified: 0 violations, wired as a PreToolUse hook.
- [x] ~~Docker baseline (`Dockerfile`, `docker-compose.yml`).~~
- [x] ~~Quality tooling: TS strict mode, path aliases, ESLint, Prettier, Husky, lint-staged.~~ Verified: `npm run check` exit 0.
- [x] ~~Directory structure (`page-objects/`, `fixtures/`, `tests/`, `test-data/`, `types/`, `helpers/`).~~

---

## `docs/PLAN.md` Phase 2 — Lean agentic workflow (Verified, complete 2026-11-14)

Commits `3c35388`, `7186750`. Full item-by-item detail of what moved where is
in `docs/INTENT.md` §3/§5/§11 - this is the checklist, not the rationale.

- [x] ~~`specs/TEMPLATE.md` created; proven on a real target as `specs/saucedemo.plan.md`~~, replacing the retired 443-line Sauce Demo workbook with zero scenarios or defects dropped.
- [x] ~~`docs/templates/README.md` trimmed to the shared vocabulary~~ (IDs, priority math, SFDIPOT, the 3 tours, the 11 oracles, test techniques, automation-decision scoring, defect severity/status, the confidence rubric).
- [x] ~~`explorer` agent rewritten~~: Stage 0 (Intake) + Stage 1 (Explore), full checklist and 7 guardrails inline, no external 285-line template to read first.
- [x] ~~`verifier` agent created~~ (closed the gap `D-004` named but never built): Stage 5, read-only tools only (no Edit/Write), the 12-area review table inline.
- [x] ~~`scenarios`, `test-spec`, `pr-review` skills rewritten; `automation-design` and `evidence` retired into `test-spec`.~~
- [x] ~~Mechanical agnosticism check added~~ (`check-docs.ts` + `REGISTRY.md`) - fails the build if any agent/skill names a specific target.
- [x] ~~`AGENTS.md` rewritten lean.~~
- [x] ~~`docs/LOG.md` pruned~~ of 5 entries (`D-001`, `D-005`, `D-006`, `D-011`, `D-020`, `L-004`) whose cause no longer exists.
- [x] ~~6 retired phase templates deleted~~ (`01-EXPLORATION` through `06-PR-REVIEW`).
- [x] ~~Confidence rubric added~~: `docs/templates/README.md` (the one definition), `docs/INTENT.md` §3/§4, all 4 agent/skill files report it.
- [ ] **Open**: `.mcp.json`/`.agents/mcp_config.json`/`.codex/config.toml` still hardcode the Sauce Demo/BillPay origins in `--allowed-origins` - a real agnosticism gap (`docs/INTENT.md` §2). Stage 0 Intake now says to add a new target's origin there by hand; no mechanical check yet that this list matches `REGISTRY.md`. Folded into Phase 3 below.
- [ ] **Open**: the confidence rubric itself is not mechanically enforced - nothing verifies a stage actually reported it, or that the gate (`Confidence >= 8` and `Unknowns: none`) was honestly met. Folded into Phase 3 below.

---

## `docs/PLAN.md` Phase 3 — Evals (Verified, complete with one honest caveat)

- [x] ~~Guardrail-checker eval~~ (`scripts/guardrails/check-rules.eval.ts`, `npm run guardrails:eval`, wired into `npm run check`): 11 known-bad/known-good cases. Found and fixed a real bug while building it - the `NO_XPATH` pattern failed on a common XPath like `"//button[@id='submit']"` because its exclusion-based middle broke on an embedded quote of the other kind.
- [x] ~~Explorer eval~~ (`scripts/evals/explorer.eval.ts`, `npm run eval:explorer`): asserts `specs/saucedemo.plan.md` still names `problem_user`'s broken image (`DEF-002`), `error_user`'s exception (`DEF-003`), `DEF-001`, and the two explicit not-covered accounts. **Honest scope**: this is a regression guard on recorded ground truth, not a live re-run of the explorer agent against Sauce Demo - a genuine live re-run would need a real LLM call and a browser, too costly/flaky to run on every `npm run check`. Verified it catches an injected regression (renamed a finding) before trusting it.
- [x] ~~Mechanical check that a `specs/<target>.plan.md` contains a well-formed `## Confidence Log`~~ (`checkConfidenceBlocks()` in `check-docs.ts`): the three fields present, `Confidence` an integer 1-10, per entry. Verified it actually catches a broken entry (out-of-range score, missing field) before trusting it. `specs/saucedemo.plan.md` backfilled with real, honestly-scored entries for the work already done.
- [x] ~~Mechanical check that `--allowed-origins` matches `REGISTRY.md`~~ (`checkAllowedOrigins()` in `check-docs.ts`): added an Origin column to the registry; every active target's origin must appear in all three MCP configs, and any origin in a config that isn't an active registry target is flagged as orphaned. Verified it catches an injected stale origin before trusting it. Closes the Phase 2 agnosticism gap above.
- [ ] **Open, not done today**: framework self-tests for the docs checker (`check-docs.ts`) itself are not persisted as an automated eval, unlike the guardrail checker's. Each new check above (`checkConfidenceBlocks`, `checkAllowedOrigins`) was manually verified during this session to catch an injected failure and then restored - real evidence it works today, but not a standing regression test the way `check-rules.eval.ts` is. `check-docs.ts`'s functions read hardcoded relative paths directly rather than taking an injectable base directory, which would need a small refactor first to test cleanly - deferred rather than rushed.
- [x] ~~Cleanup pass against `docs/INTENT.md`: README.md's entire "6-phase workflow" section, its project-structure listing, skills/agents table, and "Adapting this to your own application" guide all still described the retired process as current - rewritten to the Stage 0-5 pipeline. `CORE_PRINCIPLES.md`'s one stray "Phase 2" reference fixed to "Stage 2."~~ Swept the rest of the repo (CI workflow, `.mcp.json`/`.agents`/`.codex` configs, orphaned files, empty directories, TestDino leftovers) - nothing else found.

## `docs/PLAN.md` Phase 4 — Visual regression suite (Verified, complete with one open item)

- [x] ~~Scope agreed: which pages, which viewports, how many baseline variants.~~
      5 scenarios (`SC-011`-`SC-015`: login, inventory, cart, checkout info step,
      checkout overview step) x 3 projects (`desktop-chrome`/`tablet`/`mobile`,
      the latter two `webkit`-engine per their iPad/iPhone device presets) = 15
      screenshots. New Risk `R-008` added to `specs/saucedemo.plan.md`.
- [x] ~~Specs written with committed, Docker-generated baselines.~~
      `tests/visual/{login,inventory,cart,checkout}.spec.ts`. Baselines generated
      via `docker compose run --rm visual-tests npm run test:visual --
--update-snapshots` (approval asked and given first, per
      `CORE_PRINCIPLES.md` §6). `docker-compose.yml`'s `visual-tests` service
      pinned to `platform: linux/amd64` so baselines generated on an Apple
      Silicon (arm64) laptop still match CI's amd64 `ubuntu-latest` runners -
      verified by re-running the suite against the committed baselines
      afterward: 15/15 passed. `npm run check` passes.
- [x] ~~Wired into the CI matrix.~~ `.github/workflows/playwright.yml`'s
      `test` job matrix: new `visual` entry, `browser: 'chromium webkit'` (both
      engines needed - see above). Verified on PR #5 (`gh pr checks`):
      `test (visual, visual, chromium webkit)` passed on a real
      `ubuntu-latest` run, alongside every other existing leg - not just a
      local Docker pass.

## `docs/PLAN.md` Phase 5 — Database testing, scoping only (Verified, complete)

- [x] ~~Decide: bring a concrete target with real DB access, or document a
      through-the-API/UI data-integrity testing strategy.~~ Decided:
      document the strategy (`CORE_PRINCIPLES.md` §8, "Database Testing
      Without Direct Access") - no new target brought in this pass. Covers
      round-trip persistence, isolation under concurrency (referencing the
      already-proven `isolatedUser` pattern), referential integrity observed
      indirectly, and idempotency - explicitly not SQL/schema/transaction
      testing. Gated to be superseded the moment Stage 0 Intake confirms a
      target with real DB access, per `docs/INTENT.md` §8. Zero new test files,
      zero new target facts - `npm run check` passes.

---

## `docs/PLAN-V2.md` v2 Phase 0: foundations and early fixes (complete with unchecked items, not Done)

Recorded 2026-12-04. Commits `9ba5013`, `694f566`, `07926f9`. **Not "Done"** under
`docs/INTENT.md` §3: the verifier reported Confidence 8/10 with Unknowns that are
not none (listed at the end of this entry).

- [x] ~~L1-04: every stage's agent or skill has a Done and stop section~~ (new rule in `check-docs.ts`; limit tracked for Phase 4a).
- [x] ~~L1-07: stale "workbook" wording removed from `CORE_PRINCIPLES.md`, D-008 and D-018; locator rows match §12.4.~~ `docs/LOG.md` line 9 still says it, outside this item.
- [x] ~~L1-12: MIT `LICENSE`, package files and INTENT line.~~
- [x] ~~L1-13: verifier review for trace, duplication and unneeded code.~~ Verifier: "pass, with notes" (the pass rule is stated in INTENT, D-027 and the plan; the "Lean" row overlaps "Complexity").
- [x] ~~L2-08: a missing LCP measurement fails~~ (shown through the audit config; `test:baseline` arrives in Phase 3). This corrects the older entry below that says it was fixed 2026-11-10: for LCP it was not.
- [x] ~~Early fixes: README `env:config` command, invented oracle on `DEF-003`, verifier Done section and Antigravity frontmatter, `pr-review` naming both copies.~~
- [x] ~~Must-pass rule and v2 decisions logged (`D-027`, `D-028`).~~
- [ ] L1-06: not part of this phase; moved to Phase 4b.

### Evidence: clean run on the committed tree (`07926f9`)

`npm run check` (result lines):

```text
exit 0
All matched files use Prettier code style!
All 11 guardrail eval cases passed.
All 6 ground-truth checks passed.
✅ All guardrail checks passed! Zero violations detected.
✅ All documentation checks passed across 30 files.
```

`npx playwright test --config=config/playwright.audit.config.ts web-vitals --retries=0 --reporter=list`:

```text
✓  1 [audit-chrome] › tests/audit/web-vitals.spec.ts:38:3 › Universal Core Web Vitals Audit › landing page satisfies Core Web Vitals performance budgets @audit (2.7s)
1 passed (3.1s)
```

License (`head -3 LICENSE`, then `grep` on `package.json`, `package-lock.json`, `docs/INTENT.md`):

```text
MIT License
Copyright (c) 2026 Maneesh Maddala
7:  "license": "MIT",
      "license": "MIT",
48:The repository is open source under the MIT license.
```

`grep -n -i workbook CORE_PRINCIPLES.md docs/LOG.md` (line cut short):

```text
docs/LOG.md:9:- **Scope**: framework-wide only. Decisions about one ap
```

### Evidence: failing cases, run before commit `9ba5013` with temporary edits

LCP measurement removed, old code, then new code:

```text
1 passed (2.7s)

Error: Largest Contentful Paint (LCP) must be measured and under 6000ms (Infinity = not measured)
Expected: < 6000
Received:   Infinity
```

Done/stop rule before the verifier had its section:

```text
❌ 1 documentation problem(s):
  - .agents/agents/verifier.md: has no "## Done / stop conditions" section
```

README command as it was (`npm run env:config -- saucedemo`):

```text
code: 'ENOENT',
path: 'env-config/saucedemo.env',
```

### Size report (`docs/PLAN-V2.md` §6)

| Measure                   | Before | After                         |
| :------------------------ | :----- | :---------------------------- |
| Non-test TypeScript lines | 1,526  | 1,555 (+29, the checker rule) |
| Tracked markdown files    | 29     | 30 (`docs/PLAN-V2.md`)        |
| README lines              | 405    | 405                           |

Files added: `LICENSE`, `docs/PLAN-V2.md`. Files removed: none.

### Not checked

- CI: nothing was pushed when this was written.
- The UI, API, visual and other audit specs.
- Antigravity: the verifier's tool names have not been run there.
- Whether `Explainability` is the right oracle for `DEF-003`.
- The verifier also did not check the contents of `env-config/*.env` or `.env`.

### CI result, added after the entry above

PR #9, `gh pr checks 9`:

```text
check  pass  1m8s
independence-check  pass  55s
test (api, api)  pass  42s
test (audit, audit, audit-chrome, chromium)  pass  42s
test (ui-chromium, ui, chromium, chromium)  pass  1m14s
test (ui-chromium-authenticated, ui, chromium-authenticated, chromium)  pass  37s
test (ui-firefox, ui, firefox, firefox)  pass  35s
test (ui-firefox-authenticated, ui, firefox-authenticated, chromium firefox)  pass  56s
test (ui-webkit, ui, webkit, webkit)  pass  4m39s
test (ui-webkit-authenticated, ui, webkit-authenticated, chromium webkit)  pass  5m44s
test (visual, visual, chromium webkit)  pass  1m11s
```

`main` after the merge, `gh run view 47387856707`:

```text
main e3723a0 success
success  check
success  independence-check
success  test (ui-firefox, ui, firefox, firefox)
success  test (ui-webkit, ui, webkit, webkit)
success  test (visual, visual, chromium webkit)
success  test (ui-firefox-authenticated, ui, firefox-authenticated, chromium firefox)
success  test (audit, audit, audit-chrome, chromium)
success  test (ui-webkit-authenticated, ui, webkit-authenticated, chromium webkit)
success  test (ui-chromium-authenticated, ui, chromium-authenticated, chromium)
success  test (ui-chromium, ui, chromium, chromium)
success  test (api, api)
```

This closes "CI" and "the UI, API, visual and other audit specs" under Not checked.
Antigravity and the `DEF-003` oracle stay open.

---

## `docs/PLAN-V2.md` v2 Phase 1: target file and Intake (in progress, uncommitted)

- [ ] **L3-01: partial.** The explorer wrote `specs/billpay.target.ts` and listed unknowns, but did not ask for origin confirmation itself; the owner's confirmation was relayed to it. Its confidence was 6. The scope and constraints are a draft.

Before the Intake run, `playwright test --config=config/playwright.api.config.ts --list`:

```text
Error: No target file declares an api surface
```

After it, `npm run eval:targets` (one line):

```text
PASS: real target files are valid (billpay, saucedemo)
```

- [x] ~~L2-01: the schema rejects a malformed target file with a clear message.~~
- [x] ~~L2-02: both targets have a schema-valid file.~~ BillPay content is an unconfirmed draft.
- [x] ~~L2-03: no hardcoded origin in the named files; `docs:check` fails on drift.~~
- [x] ~~L2-04: target files hold no secret values.~~ The schema guard is partial (see the tracker).

Failing cases, each with a temporary edit that was then restored:

```text
L2-01  FAIL: real target files - specs/saucedemo.target.ts is not a valid target file - database: Required
L2-02  FAIL: real target files - specs/billpay.target.ts is not a valid target file - api.healthPath: Invalid input: must start with "/"
L2-03  .mcp.json: allows "https://billpay-api.gauravkhurana-practice-api.workers.dev;https://drift.example" but the target files say "https://billpay-api.gauravkhurana-practice-api.workers.dev;https://www.saucedemo.com"; run npm run targets:sync
L2-03  config/playwright.ui.config.ts: hardcodes https://hard.example; origins belong in specs/<target>.target.ts
L2-04  FAIL: real target files - specs/billpay.target.ts is not a valid target file - auth.keyEnv: must name an environment variable (UPPER_SNAKE), never a value
```

Passing (`npm run eval:targets`, then `npm run docs:check`):

```text
PASS: real target files are valid (billpay, saucedemo)
All target eval cases passed.
✅ All documentation checks passed across 29 files.
```

Follow-up fixes after the verifier run. New eval cases first, before the fix:

```text
FAIL: an unconfirmed origin is refused - was accepted
FAIL: a protocol-relative origin is caught - found 0
FAIL: a compose default without a scheme is caught - found 0
```

After the fix:

```text
PASS: an unconfirmed origin is refused
PASS: a protocol-relative origin is caught
PASS: a compose default without a scheme is caught
PASS: comments and globs are not origins
PASS: real target files are valid (billpay, saucedemo)
All target eval cases passed.
Error: billpay has no originConfirmedOn; confirm the origin before allowing it
- config/playwright.ui.config.ts: hardcodes //x.example; origins belong in specs/<target>.target.ts
```

`npm run check` after the fixes (result lines):

```text
All matched files use Prettier code style!
All 11 guardrail eval cases passed.
All 6 ground-truth checks passed.
All target eval cases passed.
✅ All guardrail checks passed! Zero violations detected.
✅ All documentation checks passed across 29 files.
exit 0
```

### Suite results (re-run after the follow-up fixes, no `.env`, retries off)

```text
API: 13 passed (11.4s)
UI chromium and chromium-authenticated: 10 passed (9.3s)
Audit: 7 passed (4.0s)
Visual: 11 failed, 4 passed (6.2s)
```

The 11 visual failures are not comparable here: 10 need a browser that is not
installed, and desktop `SC-012` is a Mac render against a Docker baseline
(`18625 pixels (ratio 0.03 of all image pixels) are different`; cause not
established). CI decides.

### Verifier

"Changes requested", confidence 7/10: L2-01 pass, L2-02 pass on schema, L2-03
pass for the named files, L2-04 pass for current files, L3-01 partial, L1-13
pass with notes. Blocking: L3-01 and the missing evidence in this section. The
follow-up fixes have not been re-reviewed.

### Not checked

- Docker: not installed, so compose services and the image build did not run.
- CI on this change.
- Firefox, WebKit, the tablet and mobile visual projects, `independence-check`.
- Antigravity.
- Whether the browser allowlist blocks an unlisted origin in a fresh session.
- A fresh Intake run for L3-01.

---

## Historical build-out (completed before the 2026-11-14 redesign; retained for history, not live tracking)

### Authentication, API Contracts, and Full-Stack Data Patterns (Verified)

- [x] ~~Contract validation with inferred runtime types.~~ Zod schemas in `types/schemas/` (`health`, `biller`, `bill`, `payment`, `file`, `error`, `common`, `user`), zero `any`.
- [x] ~~Independent API suite execution & token handling.~~ `fixtures/api.fixture.ts` providing `authedRequest`.
- [x] ~~Full API contract test suite~~ (`tests/api/`: `health`, `categories`, `billers`, `bills`, `auth`, `files`, `resiliency`, `billing-lifecycle`).
- [x] ~~Per-run API data isolation~~ (2026-11-14, commit `6f776ba`): `billing-lifecycle.spec.ts` no longer mutates the shared `user-demo-001` account - a dedicated `isolatedUser` fixture creates a unique user + payment method per run. Stress-tested with two concurrent runs, no collision.

### Visual, Accessibility, Component, and Advanced Coverage

- [x] ~~WCAG 2.1 AA Accessibility Specification~~ (`tests/audit/accessibility.spec.ts`): full `@axe-core/playwright` scan, zero suppressions.
- [x] ~~Core Web Vitals & Performance Audit~~ (`tests/audit/web-vitals.spec.ts`): `PerformanceObserver`-based LCP/CLS/FCP/TTFB, fixed 2026-11-10 so a missing measurement fails instead of defaulting to 0.
- [x] ~~SEO & Image Lazy-Loading Audit~~ (`tests/audit/seo.spec.ts`).
- [x] ~~UI reference suite for Sauce Demo~~ (`tests/ui/saucedemo/`) - see `specs/saucedemo.plan.md` for the live scenario list; visual regression is tracked as `docs/PLAN.md` Phase 4 above, not here.

### Supervised AI Harness, Specialist Roles & Scaffolding (superseded 2026-11-14 by `docs/PLAN.md` Phase 2 above)

- [x] ~~6-Phase Engineering Lifecycle & Blueprint Templates (`docs/templates/`).~~ Superseded: all 6 phase templates retired, substance moved per `docs/INTENT.md` §3/§5/§11.
- [x] ~~Single-Workbook Target Architecture.~~ Superseded: `docs/targets/<site>.md` retired in favor of `specs/<target>.plan.md`.
- [x] ~~Agent Skills Library.~~ Superseded set (2026-11-14): `explore`, `scenarios`, `test-spec`, `pr-review`.
- [x] ~~Autonomous Exploration Agent Definition & MCP Wiring.~~ Superseded: `explorer` now also covers Stage 0 Intake; `verifier` added for Stage 5.
- [x] ~~Execution of Phase 1 Reconnaissance on TestDino~~ (6 defects logged, removed with the target 2026-10-29).

### 2026-10-29 Review Punch List (Fixed 2026-10-29, items since fully closed noted)

- [x] ~~`web-vitals.spec.ts` FCP falling back to `0`.~~ Fixed 2026-10-29.
- [x] ~~CI `independence-check` missing `chromium-authenticated`.~~ Fixed 2026-10-29.
- [x] ~~`SC-007` sort test passing vacuously on an empty array.~~ Fixed 2026-10-29.
- [x] ~~`SC-005` only asserting `toContainText('Total:')`.~~ Fixed 2026-10-29.
- [x] ~~README "5-way matrix" / stale workbook evidence.~~ Fixed 2026-10-29; the workbook itself was later retired 2026-11-14.
- [x] ~~Backend data isolation/cleanup for the BillPay API suite.~~ Fixed 2026-11-14 (`6f776ba`) - tracked above, not re-listed as open.

---

## `docs/PLAN-V2.md` v2 Phase 2: locator discipline (merged in PR #11, not Done)

Recorded 2026-12-04 on branch `v2-phase-2`. **Not "Done"** under `docs/INTENT.md` §3:
CI passed on PR #11, `main` passed on its second attempt (see below), and the Unknowns at
the end of this entry are not none.

- [x] ~~L1-02: the guardrail eval rejects raw `#id`, CSS chain, class selector and page-object assertion, and accepts the known-good cases.~~ Known gaps are tracked for Phase 4a.
- [x] ~~L1-08: Playwright lint rules over `tests/**/*.ts` with zero warnings; no complexity or file-size rule; no new dependency.~~
- [x] ~~Locators follow §12.4: 19 changed (8 role, 4 text, 7 test id); the test-id attribute comes from the target file.~~
- [x] ~~Each remaining fallback locator has its reason, including the three in the audit specs.~~
- [x] ~~`SC-008` flake fixed: the spec waits for the first image before reading sources.~~
- [x] ~~UI and visual suites green in CI on PR #11.~~ `main` after the merge did not go green: see the CI result below.

### Evidence: runs on the final uncommitted code

`npm run check` and `npm run lint`:

```text
exit 0
All matched files use Prettier code style!
All 30 guardrail eval cases passed.
All 6 ground-truth checks passed.
All target eval cases passed.
✅ All guardrail checks passed! Zero violations detected.
✅ All documentation checks passed across 29 files.
> eslint . --max-warnings=0
lint exit 0
```

Suites, local Mac, `--retries=0`, URL overrides unset:

| Run                                                   | Result                                               |
| :---------------------------------------------------- | :--------------------------------------------------- |
| UI: chromium, webkit, both authenticated, setup       | 19 passed                                            |
| UI: firefox                                           | 4 failed: browser did not launch                     |
| UI: firefox-authenticated                             | 5 failed (same cause), 1 passed                      |
| Chromium independence (`--repeat-each=2 --workers=4`) | 19 passed                                            |
| `SC-008`, `--repeat-each=30 --workers=4`, chromium    | 30 passed                                            |
| `SC-008`, same, webkit                                | 30 passed                                            |
| Visual                                                | 14 passed, 1 failed (desktop `SC-012`, 18625 pixels) |
| Audit                                                 | 7 passed                                             |

The visual baselines are Docker/Linux. The same desktop difference appeared on a clean
`HEAD` copy; CI decides. No baseline was regenerated.

### Evidence: failing cases, run before the matching change

```text
8 of 26 guardrail eval case(s) failed.     (new rules not yet written)
4 of 30 guardrail eval case(s) failed.     (:has, :not, :is, :has-text)
lint exit 0                                (waitForTimeout in auth.setup.ts, old lint pattern)
21 failed, 9 passed                        (SC-008 x30 on chromium, before the fix)
```

With the image locator broken on purpose, `SC-008` still reports its message:

```text
Error: inventory must list at least one product
```

### Verifier

- First run: "Changes requested" (about 8/10). Blocking: `div:has(.a)`, `:not(.x)` and `:is(#a)` evaded the checker. Fixed, failing cases first.
- Second run: "Approved", no blocking findings; confidence "high on the diff review and local chromium/webkit results; unverified for Firefox and CI", not scored against the rubric.
- Changed after the second run, not re-reviewed: the three audit reason comments, the stricter URL pattern in `auth.setup.ts`, the `SC-008` wait moved into the spec, tracker rows and this entry.

### Size report (`docs/PLAN-V2.md` §6)

| Measure                   | Before | After                                 |
| :------------------------ | :----- | :------------------------------------ |
| Non-test TypeScript lines | 1,837  | 2,001 (+164: checker rules, resolver) |
| Tracked markdown files    | 29     | 29                                    |
| README lines              | 410    | 410                                   |

Files added: none. Files removed: none. Protected files changed:
`scripts/guardrails/check-rules.ts`, the UI and visual configs, `eslint.config.mjs`.

### Not checked

- CI, and the Docker visual baselines.
- Firefox: it does not launch on this Mac.
- The API suite.
- `auth.setup.ts` no longer waits for the page `load` event.
- `testIdAttributeFor` has no eval case.

### CI result, added after the entry above

PR #11 (head `336e5e3`, merged as `8fec907`), `gh pr checks 11`:

```text
check  pass  23s
independence-check  pass  49s
test (api, api)  pass  34s
test (audit, audit, audit-chrome, chromium)  pass  49s
test (ui-chromium, ui, chromium, chromium)  pass  34s
test (ui-chromium-authenticated, ui, chromium-authenticated, chromium)  pass  39s
test (ui-firefox, ui, firefox, firefox)  pass  43s
test (ui-firefox-authenticated, ui, firefox-authenticated, chromium firefox)  pass  59s
test (ui-webkit, ui, webkit, webkit)  pass  53s
test (ui-webkit-authenticated, ui, webkit-authenticated, chromium webkit)  pass  1m17s
test (visual, visual, chromium webkit)  pass  59s
```

`main` after the merge, `gh run view 47410252141`:

```text
main 8fec907 completed failure
success  check
success  independence-check
success  test (visual, visual, chromium webkit)
success  test (ui-webkit-authenticated, ui, webkit-authenticated, chromium webkit)
success  test (ui-firefox, ui, firefox, firefox)
success  test (ui-chromium-authenticated, ui, chromium-authenticated, chromium)
success  test (audit, audit, audit-chrome, chromium)
success  test (ui-chromium, ui, chromium, chromium)
failure  test (api, api)
cancelled  test (ui-webkit, ui, webkit, webkit)
success  test (ui-firefox-authenticated, ui, firefox-authenticated, chromium firefox)
```

- `api`: `billing-lifecycle.spec.ts` failed twice (first try and retry), `Expected: "paid"`, `Received: "pending"` after 10 s; 12 other tests passed.
- `ui-webkit`: cancelled at the 15-minute job limit during `Install Playwright browser`; the suite did not run on `main`.
- The merge commit and the PR head have the same tree (`fac6c54`), which passed both jobs on the PR. The cause of the pending bill status was not established.

This closes "CI" and "Firefox" under Not checked. The other items stay open.

`main` re-run of the two failed jobs, once, no retries added
(`gh run view 47410252141`):

```text
main 8fec907 attempt 2 success
success  test (api, api)
success  test (ui-webkit, ui, webkit, webkit)
success  check
success  test (ui-chromium, ui, chromium, chromium)
success  test (audit, audit, audit-chrome, chromium)
success  test (ui-firefox, ui, firefox, firefox)
success  independence-check
success  test (ui-chromium-authenticated, ui, chromium-authenticated, chromium)
success  test (visual, visual, chromium webkit)
success  test (ui-firefox-authenticated, ui, firefox-authenticated, chromium firefox)
success  test (ui-webkit-authenticated, ui, webkit-authenticated, chromium webkit)
```

---

## `docs/PLAN-V2.md` v2 Phase 3: baseline (merged in PR #12, not Done)

Recorded 2026-12-04. Local evidence is from a Mac with no Docker. CI evidence (`gh run view`, baseline and independence jobs):

```text
47420762543 pull_request 9811b6b attempt 2 failure: baseline (billpay)=success, independence-check=success, baseline (saucedemo)=success, baseline (todomvc)=failure
47426578613 pull_request b450e77 attempt 1 failure: baseline (saucedemo)=success, independence-check=success, baseline (todomvc)=failure, baseline (billpay)=success
47427450909 pull_request b909c10 attempt 1 success: baseline (billpay)=success, baseline (saucedemo)=success, independence-check=success, baseline (todomvc)=success
47427819391 push b8c2703 attempt 1 success: baseline (todomvc)=success, independence-check=success, baseline (saucedemo)=success, baseline (billpay)=success
```

- [x] ~~L2-05~~: passed in CI, `main` run 47427819391 (`b8c2703`, `success`). `baseline (saucedemo)`: `✓ 2 [audit-chrome] › tests/audit/baseline-smoke.spec.ts:7:3 › Baseline smoke › every key page loads without errors @baseline (848ms)`, `smoke, accessibility, performance: passed`.
- [x] ~~L2-06~~: passed in CI, `main` run 47427819391 (`b8c2703`, `success`). `baseline (saucedemo)`: `Accessibility scope: WCAG 2.0/2.1 A and AA rules plus target-size (2.2); critical and serious impact only.`, `✓ 1 [audit-chrome] › … key pages satisfy WCAG 2.1 AA accessibility standards @audit @baseline (3.0s)`.
- [x] ~~L2-09~~: passed in CI, `main` run 47427819391 (`b8c2703`, `success`). `baseline (billpay)`: `✓ 6 tests/api/billing-lifecycle.spec.ts:10:1 › … @api (12.0s)`, 13 of 13 tests `✓`, `api: passed (playwright-report/api)`.
- [ ] L2-10: held until the Phase 5 fresh-target Intake proof. It requires the second target to be a fresh app Intake has not seen, and the TodoMVC Intake did not reach the app. Shown so far in run 47427819391: same runner on three targets: `baseline (todomvc)`: `API checks: not run: no api surface declared`; `baseline (billpay)`: `UI checks: not run: no ui surface declared`.
- [ ] **L2-07: partial.** Updated 2026-12-04.
  - Proven: local record and compare on the Mac. A first run in CI records and says so, `main` run 47427819391 (`b8c2703`, conclusion `success`):
    - `baseline (saucedemo)`: `15 passed (11.6s)`, `Recorded 15 baselines; nothing compared`
    - `baseline (todomvc)`: `3 passed (3.4s)`, `Recorded 3 baselines; nothing compared`
  - Done, not yet committed: those 18 Linux PNGs, from artifacts `baseline-snapshots-saucedemo` and `baseline-snapshots-todomvc`, are in `tests/visual/snapshots/<project>/baseline/<target>/linux/`.
  - Not proven: a CI run comparing against them (needs commit and push), a visual difference failing in CI, and the Docker result matching CI (`npm run test:visual:docker` not run).
- [ ] L2-11: ran in CI, `main` run 47427819391 (`success`), not yet ticked. `baseline (saucedemo)`: `Running 3 tests using 1 worker`, `Running 15 tests using 1 worker`; `baseline (todomvc)`: `Running 3 tests using 1 worker` twice; `baseline (billpay)`: `Running 13 tests using 1 worker`, `13 passed (22.8s)`; `independence-check=success`. Retries off comes from the `--retries=0` flag in `scripts/baseline.ts`; the logs do not print it. Owner: tick after the next CI run shows the flags in the log.

### CLS default (a missing measurement fails)

Old code, with the CLS observer removed (temporary edit):

```text
1 passed (2.6s)
```

Final code, same removal, then an unsupported entry type (temporary edits):

```text
Error: /: CLS must be measured and <= 0.25 (Infinity = not measured)
```

Code before the last review round, unedited, `todomvc` and `saucedemo` web vitals: `1 passed` each.

### Credential variables named by the target file are read

`SAUCEDEMO_PASSWORD` empty, then wrong:

```text
Error: Login needs SAUCEDEMO_PASSWORD to be set (named by the target file)
Error: Login failed: the form at / was still showing after 30s. Check the values of SAUCEDEMO_USERNAME and SAUCEDEMO_PASSWORD, and auth.labels in the target file.
```

With the right values, `TARGET=saucedemo npm run test:baseline`:

```text
smoke, accessibility, performance: passed (playwright-report/audit)
first-visit visual: passed (playwright-report/visual)
API checks: not run: no api surface declared
```

### Runner and `npm test` rules (failing case, then final behavior)

All API tests skipped (temporary edit), old runner, then new:

```text
api: passed (playwright-report/api)
api: FAILED: no test passed (playwright-report/api)
```

Failing smoke with no baselines (temporary edit), old runner, then new:

```text
Recorded 15 baselines; nothing compared
first-visit visual: not recorded: the checks above failed
```

TodoMVC `nodes` set to 5, then 4: `"message": "expected 5, found 4"`, then `1 passed`.

`TARGET= npm test`:

```text
npm test needs TARGET to name a target with both a ui and an api surface; TARGET is not set.
Available: billpay (api), saucedemo (ui), todomvc (ui).
Run one suite at a time instead, for example TARGET=<name> npm run test:ui
```

### Fresh-clone quickstart (clone plus the uncommitted changes)

`npm ci`, `npx playwright install chromium` (browsers already cached on this Mac),
`TARGET=todomvc npm run test:baseline`:

```text
baseline exit 0
Known, not failing: color-contrast (DEF-004, see docs/targets/todomvc-defects.md; 2026-12-04)
smoke, accessibility, performance: passed (playwright-report/audit)
first-visit visual: passed (playwright-report/visual)
Recorded 3 baselines; nothing compared
API checks: not run: no api surface declared
```

### Size report (`docs/PLAN-V2.md` §6)

| Measure                   | Before | After |
| :------------------------ | :----- | :---- |
| Non-test TypeScript lines | 2,001  | 2,348 |
| Tracked markdown files    | 29     | 30    |
| README lines              | 410    | 416   |

Files added: `scripts/baseline.ts`, `scripts/require-full-target.ts`,
`helpers/baseline.helper.ts`, `helpers/login.helper.ts`,
`tests/audit/baseline-smoke.spec.ts`, `tests/visual/baseline-first-visit.spec.ts`,
`specs/todomvc.target.ts`, `docs/targets/todomvc-defects.md`. Files removed: none.

### Unknowns

- CI for this change, including the `baseline` job and its artifact layout.
- Docker, the compose commands, and Linux baselines.
- Firefox and Windows.
- A real TodoMVC Intake: the explorer did not reach the app.
- The last fixes (30 s sign-in, record text) have not been reviewed by the verifier.
