# Workbench v2: implementation plan (draft for review)

This plan implements `docs/INTENT.md` v2 (merged to main on Dec 4, 2026). INTENT wins if the two disagree. Nothing here starts until the owner approves that phase.

**Status: revision 3. Ready for the owner's read; only v2 Phase 0 goes to Claude Code first.** Revised Dec 4 after two independent reviews (Codex and Antigravity), a claim-by-claim check against the code, and the owner's decisions A to G. Sections 3 and 4 and the coverage map now agree. Section 9 records every finding and what was done with it. Claims are tagged by evidence: read, ran, or taken from a document and not verified.

## 1. Ground rules

- **Done is checkable by someone else.** Each criterion is a script check, something the verifier agent can confirm on the live app or the files, or a named human decision. "The agent says it is done" never counts.
- **Good means specific to this app, tied to a risk, and able to fail.** Length never matters. Every item traces back by ID to a finding, risk or requirement. Each scenario and test case names the oracle it relies on, from the 11 in INTENT, with a one-line concrete source (the requirement text, the WCAG criterion, the comparable page).
- **The agent never makes things up.** Anything it could not check goes in the `Unknowns` field of its confidence block, in plain words. The verifier marks such items "not checked".
- **The verifier checks, the owner decides.** The merge and every phase approval stay with the owner.
- **Every phase traces to an INTENT number and ends with a test the owner can run.** A phase with no INTENT trace is drift and gets flagged first (INTENT §9).
- **No git action without the owner's permission.** The agent stops at a ready change on a branch and opens a pull request only when the owner says so. Work stays local until the owner commits, pushes and merges.
- **Every factual claim carries its evidence.** A checklist item is listed only after its failing case has been shown. A claim taken from a document and not checked against code is labeled as such.
- **No "works everywhere" claim.** The README states support only for the coding agents that passed the first-run test, in a support table.

## 2. Inventory on main (5a0f9e8)

Revised Dec 4. Evidence tags: **read** (opened the file), **ran** (ran the command, saw output), **doc** (taken from a ledger or document, not checked against code). Only `npm run check` has been run (exit 0). The Playwright suites run in CI, not in check.

| Status     | Item                                                                                                                                                                                                                                                                                                                      | Evidence                                              | INTENT         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------- |
| Present    | Rulebook: CORE\_PRINCIPLES.md, 4 guardrail rules, docs checker (`check-docs.ts`: file references, log, confidence blocks, allowed origins, process-layer agnosticism, skill copies, agent bodies, Claude tool names against an allowlist, instruction stubs, AGENTS digest, MCP allowlists), Husky, ESLint, Prettier, tsc | ran `npm run check`, exit 0; read `check-docs.ts`     | §7, §12        |
| Present    | Explorer and verifier agents; explore, scenarios, test-spec, pr-review, claims-audit skills; confidence rubric; spec template (Confidence, Unknowns, Rationale; no Status field)                                                                                                                                          | read                                                  | §3, §4         |
| Present    | Suites: 9 UI tests plus 1 setup, 13 API, 5 visual specs (15 Docker baselines), 7 audit tests. Visual specs log in through the UI and run stateful flows; the audit specs open `/`                                                                                                                                         | read; counted `test(` calls, not `describe` or `step` | §8             |
| Present    | CI matrix (3 browsers, authenticated, api, audit, visual) plus independence check; Docker visual at linux/amd64                                                                                                                                                                                                           | read `playwright.yml`, `docker-compose.yml`           | §8, §12.6      |
| Half done  | Agnosticism: the process layer is checked, but `.mcp.json`, `.agents/mcp_config.json` and `.codex/config.toml` hardcode origins, and fallback URLs sit in four Playwright configs, `fixtures/api.fixture.ts` and `docker-compose.yml`                                                                                     | read                                                  | §2             |
| Half done  | Locator order: the checker only blocks XPath. In page objects: 18 `data-test` locators, 1 CSS chain, 7 role, label or text. Test-id attribute not configured                                                                                                                                                              | read, grep of page-objects/                           | §12.4          |
| Half done  | Accessibility baseline: the spec filters to critical and serious impact only; WCAG 2.1 AA tags plus one 2.2 rule                                                                                                                                                                                                          | read `accessibility.spec.ts`                          | §8             |
| Known bug  | `web-vitals.spec.ts`: LCP defaults to 0 and the catch swallows errors, so the LCP check can pass without measuring. The ledger says it was fixed; the code says otherwise                                                                                                                                                 | read                                                  | §8             |
| Known bug  | README quick-start line 63 has a broken command; `saucedemo-defects.md` line 26 names an oracle ("Conformance to spec") that is not one of the 11; verifier agent has no Done section and no Antigravity frontmatter; `pr-review` points only to the Claude copy                                                          | read                                                  | §3, §12        |
| Half done  | Confidence gate: block format is checked, honesty and Status are not; no self-tests for the docs checker; hook is Claude-only (doc L-003); nothing proves Codex, Cursor or Gemini follow AGENTS.md                                                                                                                        | read, doc                                             | §3, §10, §12.1 |
| Pending    | Target file and the baseline that reads it                                                                                                                                                                                                                                                                                | nothing exists                                        | §13            |
| Pending    | Layer checklists run on the Mac                                                                                                                                                                                                                                                                                           | not run                                               | §14            |
| Pending    | Scenario-quality and test-case-quality evals; healing loop for a test that was green and now fails                                                                                                                                                                                                                        | none                                                  | §10            |
| Pending    | Open source: `package.json` says ISC and `private: true`; no LICENSE, CONTRIBUTING, SECURITY, templates                                                                                                                                                                                                                   | read                                                  | §1             |
| Unverified | Whether the Husky pre-commit hook actually blocks a bad commit; whether BillPay publishes an OpenAPI spec                                                                                                                                                                                                                 | not tested                                            | §7, §8         |

## 3. Done and good, per stage

INTENT §4 owns the Done criteria and each agent carries them inline. This table sharpens them; it adds no new copy. A stage is recorded Done only with `Status: Done`, Confidence of 8 or more and Unknowns none (checked by `docs:check`, L3-08). If any check cannot run, the stage reports it under Unknowns and is not done. Good examples are real entries in the example target's spec, tagged "reference" with a one-line reason. Weak examples live only as eval fixtures. Agent and skill files point to them and name no app (INTENT §2).

| Stage        | Done when (checkable)                                                                                                                                                                                                                              | Good looks like                                                                             | Weak looks like                                                                      | Checked by                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 Intake     | Target file holds URL, login, key pages, surfaces, test-id attribute, constraints, scope. Origin confirmed with the owner before probing. Agent reached the app and recorded it. Unanswered items marked unknown and sent to the owner.            | Specific facts: which surfaces, which accounts, what must not be touched                    | "Web app, test everything"; scope with no exclusions                                 | Schema check on the target file (L2-01); owner confirms scope                                                                                 |
| 1 Explore    | Every SFDIPOT dimension, tour and oracle is covered, N/A with a reason, or a finding. Each finding records account, steps and observed result from the live app.                                                                                   | "As problem\_user, inventory images do not load; standard\_user shows them"                 | "Inventory may have image issues"                                                    | Script (no blank oracle, oracle names match the 11); verifier re-runs 2 to 3 sampled findings. A finding it cannot reproduce fails the stage. |
| 2 Scenarios  | Every risk-bearing finding maps to a scenario, charter or "Not covered, because…". Each scenario has risk, priority, technique, oracle with its source, decision.                                                                                  | One user-visible failure that would hurt, linked to a finding, with a way to tell it failed | "Verify checkout works" (cannot fail in a specific way)                              | Script (links resolve, fields present); verifier judges priority against risk                                                                 |
| 3 Test cases | Every Automate scenario has user-level steps and expected results with real values, one scenario ID. Expected values come from the live app or a written contract.                                                                                 | "Add two named products; cart total equals the sum of the two prices shown"                 | "Totals are correct"; "enter valid data"                                             | Script (no placeholders); verifier confirms expected values on the app                                                                        |
| 4 Automation | Each test case has a spec; `npm run check` passes; passes on the real app or fails exactly as expected for a known defect (`test.fail()`); follows INTENT §12 (locator order, web-first assertions, no fixed waits).                               | A test that goes red when the behavior is broken on purpose                                 | An always-green test, such as a constant page title or a sort check on an empty list | Script plus a mutation check: break the behavior (invert an assertion or fault a route), confirm the test fails                               |
| 5 PR review  | Every changed path checked against its guardrails; verifier ran `npm run check` and the affected specs and quotes the real output; verdict cites a guardrail or scenario. Merge stays with the owner; the agent stops at a ready diff on a branch. | "Rejected: fixed wait at line 42 breaks guardrail X; output attached"                       | "Looks good" with no output                                                          | The quoted output itself; the owner                                                                                                           |

## 4. Layer checklists (INTENT §14)

The items below were derived by walking every numbered INTENT item that applies to a layer, not by choosing a round number. The count differs per layer because INTENT needs different things from each.

Pass rule, per layer, never averaged: every must-pass item (MP, confirmed by the owner Dec 4) passes, and at least 80% of the remaining items pass. Every item is pass or fail, run on the owner's Mac, and listed only after its failing case has been shown. Items marked review are judged by the verifier and decided by the owner. The phase column uses the v2 numbering from section 5.

### Layer 1: rulebook and enforcement (13 items)

| ID           | Pass when                                                                                                                                                                                                                                                | How to run                                                | INTENT           | Phase |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ---------------- | ----- |
| L1-01 MP     | `npm run check` exits 0                                                                                                                                                                                                                                  | `npm run check`                                           | §7, §12.6        | now   |
| L1-02        | The guardrail eval rejects known-bad cases (fixed wait, XPath, any, pseudo-Gherkin, raw #id, CSS chain, assertion inside a page object) and accepts known-good ones                                                                                      | `npm run guardrails:eval`                                 | §5, §12.4, §12.5 | 2     |
| L1-03 MP     | The process layer names no target, and adding a target name to AGENTS.md makes docs:check fail (negative test)                                                                                                                                           | `npm run docs:check` plus eval case                       | §2               | 4a    |
| L1-04        | Every stage's agent or skill carries a Done and a stop section                                                                                                                                                                                           | `npm run docs:check`                                      | §3, §4           | 0     |
| L1-05        | Oracle names, SFDIPOT dimensions and tour names match the shared vocabulary word for word, in agents, skills, specs and defect ledgers (L-010)                                                                                                           | `npm run docs:check`                                      | §5               | 4a    |
| L1-06        | Behavioral: a verifier run leaves `git status --porcelain` unchanged, and the explorer writes only under `specs/` and `docs/targets/` (MCP client configs are written by the sync script, never by the explorer). Extends the existing tool-name checker | verifier and explorer runs, then `git status --porcelain` | §3               | 4b    |
| L1-07        | One-time cleanup done: no stale "workbook" wording in `CORE_PRINCIPLES.md`, LOG D-008 and D-018; locator rows match §12.4. No permanent word ban                                                                                                         | grep, then `npm run docs:check`                           | §12.4            | 0     |
| L1-08        | Lint runs the Playwright plugin rules with zero warnings. No complexity or file-size rules (decision F); no new dependency                                                                                                                               | `npm run lint`                                            | §12.3, §12.5     | 2     |
| L1-09        | A bad commit from a plain terminal is blocked by Husky, and CI runs the same check. Not yet demonstrated                                                                                                                                                 | try a commit with a fixed wait; CI check job              | §12.1            | now   |
| L1-10        | The docs checker has persisted self-tests that fail on bad input                                                                                                                                                                                         | `npm run docs:eval`                                       | §10              | 4a    |
| L1-11        | Every `specs/*.plan.md` has a well-formed Confidence Log with a `Status` and an Unknowns field                                                                                                                                                           | `npm run docs:check`                                      | §3               | 4a    |
| L1-12        | MIT LICENSE exists, `package.json` says MIT, and INTENT states the repo is open source                                                                                                                                                                   | file check                                                | §1 (v2 line)     | 0     |
| L1-13 review | No new file or rule without an INTENT number; no fact stated in two places; no unneeded code (DRY, YAGNI)                                                                                                                                                | verifier review of each PR                                | §3, §12.2, §12.3 | 0     |

### Layer 2: deterministic baseline (11 items)

| ID       | Pass when                                                                                                                                                                                                     | How to run                               | INTENT          | Phase |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------- | ----- |
| L2-01    | The target file schema accepts a valid file and rejects a malformed one with a clear message                                                                                                                  | schema test                              | §13             | 1     |
| L2-02    | Sauce Demo and BillPay each have a valid target file                                                                                                                                                          | schema test                              | §13             | 1     |
| L2-03    | No origin is hardcoded in the four Playwright configs, the API fixture, `docker-compose.yml` or the MCP client configs; the sync script generates the MCP origins and `docs:check` fails on drift             | `npm run docs:check`                     | §2              | 1     |
| L2-04    | Target files hold no secret values; credentials are named by environment variable (design choice, owner to confirm)                                                                                           | schema test                              | §1 Stage 0, §13 | 1     |
| L2-05    | The smoke check runs from the target file and passes on Sauce Demo                                                                                                                                            | `TARGET=saucedemo npm run test:baseline` | §13             | 3     |
| L2-06    | Accessibility check runs from the target file: WCAG 2.1 AA tags plus the single axe 2.2 rule `target-size`, critical and serious impact only unless the owner chooses otherwise. The report states this scope | `npm run test:baseline`                  | §8, §13         | 3     |
| L2-07    | Visual check runs against committed Docker baselines, and the Docker result matches CI. A new target's first run records baselines and says so                                                                | CI plus `npm run test:visual:docker`     | §12.6, §13      | 3     |
| L2-08    | Performance check (Web Vitals): a missing LCP measurement fails and never defaults to 0 (the current spec defaults to 0). Shown by removing the measurement once                                              | `npm run test:baseline`                  | §8, §13         | 0     |
| L2-09    | API checks run from a spec when the target provides one; BillPay passes. If BillPay has no spec, existing contract tests run from the target file                                                             | `npm run test:baseline`                  | §8, §13         | 3     |
| L2-10 MP | The same baseline runs on two targets with no code change, the second being a fresh app Intake has not seen before, and a surface a target lacks (no API, no DB) produces no vacuous failure                  | run on both targets                      | §2, §8, §13     | 3     |
| L2-11 MP | Every baseline project runs in CI with one worker and retries off, and the independence check is green                                                                                                        | CI                                       | §12.5, §12.6    | 3     |

### Layer 3: agentic pipeline (11 items)

| ID           | Pass when                                                                                                                                                                                                                                              | How to run                            | INTENT  | Phase  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | ------- | ------ |
| L3-01        | Intake, run by a coding agent on BillPay, writes a valid target file, confirms the origin with the owner before probing, and lists what it could not confirm                                                                                           | agent run, then schema test           | §1, §13 | 1      |
| L3-02        | The explorer eval passes (known defects found), and the verifier reproduces sampled findings                                                                                                                                                           | `npm run eval:explorer`, verifier run | §3, §4  | now, 5 |
| L3-03        | The scenario-quality eval rejects the weak fixtures and accepts the reference entries                                                                                                                                                                  | `npm run eval:scenarios`              | §10     | 4a     |
| L3-04        | The test-case-quality eval does the same for test cases                                                                                                                                                                                                | `npm run eval:testcases`              | §10     | 4a     |
| L3-05 MP     | The verifier rejects a seeded bad diff, quotes real output, and refuses to approve when a check cannot run                                                                                                                                             | verifier run on a seeded branch       | §4      | 4b     |
| L3-06 MP     | Given an unreachable target or missing credentials, the agent stops with a precise reason, lists it under Unknowns, and invents no findings                                                                                                            | agent run against a dead URL          | §3, §4  | 4b     |
| L3-07 MP     | Healing loop: a stale test is repaired with its expected behavior preserved (Fix); a real regression still fails and is escalated (Flag); unclear cases are asked (Ask). Weakened assertions, added skips, retries and sleeps are rejected by the gate | agent runs on two seeded failures     | §10     | 4b     |
| L3-08        | A stage is never recorded Done when Confidence is below 8 or Unknowns is not none; the checker rejects it                                                                                                                                              | `npm run docs:check`                  | §3      | 4a     |
| L3-09        | Every in-scope P0 and P1 scenario links to a passing test. "Not covered" is allowed only for items out of scope in Stage 0, or known defects marked `test.fail()`                                                                                      | `npm run docs:check`                  | §4      | 4a     |
| L3-10        | Support table: the same first-run task is run with Claude Code, Codex, Cursor and Gemini; the README lists only the agents that passed and records failures. No universal claim                                                                        | four agent runs                       | §12.1   | 5      |
| L3-11 review | In the Phase 5 runs the agent asks the owner only at real decisions (low confidence, ambiguity, destructive change), stops at a ready diff on a branch, and opens no pull request unprompted                                                           | owner observes the runs               | §3      | 5      |

### Coverage map: every INTENT item and where it is checked

| INTENT                                                                            | Checked by                                                                                     | Note                                                                                                   |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| §1 pipeline, Intake, PR for a human                                               | L3-01, L3-05, L3-11                                                                            | "Not generic boilerplate" is a statement of purpose, judged through L3-10                              |
| §2 agnosticism, target facts only in target files, surface gating                 | L1-03, L2-01, L2-03, L2-10                                                                     |                                                                                                        |
| §3 real checkpoints, one record per fact, isolation, evals, Done, confidence gate | L3-11, L1-13, L1-06, L3-02 to L3-04, L1-04, L1-11, L3-08                                       |                                                                                                        |
| §4 per-stage Done, target done                                                    | L1-04, L3-01 to L3-09                                                                          |                                                                                                        |
| §5 SFDIPOT, oracles, tours, guardrails                                            | L1-05, L1-02                                                                                   | Risk priority, RIMGEA and charters are not separately checked today. Decide whether they need an item. |
| §6 what was cut                                                                   | not checked                                                                                    | History. A search for the old gate text is possible but low value.                                     |
| §7 stay as is                                                                     | L1-01 and the call-out rule in section 6                                                       |                                                                                                        |
| §8 UI, API, visual, audit, DB gated                                               | L2-05 to L2-11                                                                                 | SEO: see open decisions                                                                                |
| §9 drift                                                                          | L1-13 and the working rules in section 6                                                       | A process rule, not an artifact                                                                        |
| §10 this round                                                                    | L1-10, L3-03, L3-04, L3-07                                                                     | Planning and cross-session memory stay open                                                            |
| §12.1 to 12.6                                                                     | L1-09, L3-10 / L1-13 / L1-08, L1-13 / L1-02, L1-07 / L1-02, L1-08, L2-11 / L1-01, L2-07, L2-11 | §12.2 also uses the size report in section 6                                                           |
| §13 baseline                                                                      | L2-01 to L2-11                                                                                 |                                                                                                        |

## 5. Phases

Phases are named **v2 Phase 0 to 6** so they are not confused with the old plan. Each needs the owner's explicit approval, runs on a branch, ends with `npm run check` green, and records its result in `docs/PLAN-LEDGER.md` only after verification (with the command and its output quoted). Each reports what it added and removed (section 6). The agent never commits, pushes or opens a pull request unless the owner says so. Any §7-protected file a phase touches is named in that phase and called out in the change.

### v2 Phase 0: foundations and early fixes (INTENT §1, §4, §9, §12)

- **Do, INTENT:** add the open-source (MIT) line and log the must-pass rule from §14 (both are INTENT amendments, so the owner approves the wording).
- **Do, license:** add LICENSE (MIT, "2026 Maneesh Maddala"); change `package.json` license from ISC to MIT (it stays `private: true` until the owner decides to publish to npm).
- **Do, known bugs (decision E):** fix the LCP check in `web-vitals.spec.ts` so it fails when LCP is not measured; fix the README quick-start command (use `npm run env:config -- dev`; there is no saucedemo env file); remove the invented oracle "Conformance to spec" from `saucedemo-defects.md`; give the verifier a Done section and Antigravity frontmatter; point `pr-review` at both agent copies.
- **Do, wording cleanup:** one-time removal of stale "workbook" wording in `CORE_PRINCIPLES.md` and LOG D-008/D-018. No permanent word ban.
- **Do, checks:** add a docs:check rule that every stage's agent or skill has a Done and stop section; add DRY, YAGNI and one-fact-one-place to the verifier's review table; record the size baseline; log the decisions in `docs/LOG.md`. This file is the active plan: add a one-line pointer to it at the top of `docs/PLAN.md` (the earlier plan, now shipped history) and in `docs/INTENT.md` line 7, with the wording approved by the owner.
- **§7 files touched:** `CORE_PRINCIPLES.md`, `check-docs.ts`.
- **Adds:** LICENSE, two INTENT lines, one checker rule. **Removes:** stale wording.
- **Exit:** L1-04, L1-07, L1-12, L1-13 and L2-08 pass (L1-06 moves to Phase 4b); the LCP check fails when its measurement is removed (shown once, then restored).

### v2 Phase 1: target file and Intake (INTENT §2, §13, Stage 0)

- **Why first:** the test-id attribute and the origins both live in the target file, so locator work and the baseline need it to exist.
- **Do:** define one small typed target file (Zod): URL, login method, key pages, surfaces, test-id attribute, constraints, scope. Environment variable names for credentials, never secret values. Write files for Sauce Demo and BillPay from their existing Intake text. It replaces `REGISTRY.md` (decision G) and the Stage 0 Intake block in `specs/TEMPLATE.md`.
- **Do, origins:** static client configs (`.mcp.json`, `.agents/mcp_config.json`, `.codex/config.toml`) cannot read TypeScript, so a small sync script writes the allowed origins from the target files and `docs:check` fails when they drift. The same script covers the fallback URLs in the four Playwright configs, `fixtures/api.fixture.ts` and `docker-compose.yml`.
- **Do, Intake:** the explorer's Intake step writes the target file and confirms the origin with the owner before probing the live site.
- **§7 files touched:** the four configs, `docker-compose.yml`, `check-docs.ts`.
- **Adds:** the schema, two target files, the sync script. **Removes:** hardcoded origins, REGISTRY.md.
- **Exit:** L2-01 to L2-04 pass; L3-01 partial (agent did not ask for origin confirmation itself); completed in Phase 5.

### v2 Phase 2: locator discipline (INTENT §12.4, §12.5)

- **Do:** read the test-id attribute from the target file (Sauce Demo: `data-test`); convert page objects to the §12.4 order: role, label, text or placeholder first, then the configured test id, then a stable unique id or `data-*` with a one-line reason. Extend `check-rules.ts` to flag raw `locator('#id')` and CSS chains, with known-bad and known-good eval cases. The visual suite must stay green because the config now reads the target file.
- **§7 files touched:** `check-rules.ts`, the Playwright configs, `eslint.config.mjs` (Playwright lint rules only; no complexity or file-size rules, decision F).
- **Adds:** a few checker rules and eval cases. **Removes:** raw selectors where a role or label works.
- **Exit:** L1-02 and L1-08 pass, UI and visual suites green in CI, each remaining fallback locator has its reason.

### v2 Phase 3: baseline (INTENT §8, §13)

- **Do:** a route-level baseline (smoke, accessibility, performance, and a first-visit visual check) that loops over the key pages in the target file, run as `TARGET=<name> npm run test:baseline`. API checks run from a spec when the target names one. The existing stateful visual specs (login, cart, checkout flows) stay as they are; they are not rewritten. No second copy of tests that already exist.
- **Do, honest scope:** accessibility filters to critical and serious impact unless the owner chooses otherwise, and says so in the report; LCP and CLS failures are real failures (a missing measurement fails, never reads as 0); the first visual run on a new target records baselines and says so; baseline runs use one worker with retries off.
- **Do, quickstart:** at the end of the phase, a fresh-clone quickstart test: clone, install, run the baseline against a target, read the report. This replaces the README line-count criterion.
- **Keep:** the four separate configs.
- **Adds:** a thin target reader and one baseline spec. **Removes:** nothing planned.
- **Exit:** L2-05 to L2-11 pass, including the same baseline on two targets with no code change (Sauce Demo and a fresh target).

### v2 Phase 4a: deterministic checks (INTENT §3, §4, §10)

- **Do:** add a `Status` field to the confidence block and make `docs:check` reject Done when Confidence is below 8 or Unknowns is not none; self-tests for the docs checker; widen L1-05 to specs and defect ledgers; check that oracle names match the shared 11; check that every P0 and P1 scenario links to a test or a stated reason. The Done and stop rule checks every stage a skill covers, not just one (the scenarios skill covers two). Update `AGENTS.md` to point at `docs/PLAN-V2.md`. Weak fixtures live only under `scripts/evals/`.
- **§7 files touched:** `check-docs.ts`, `specs/TEMPLATE.md`.
- **Exit:** L1-03, L1-05, L1-10 and L3-03, L3-08, L3-09 pass.

### v2 Phase 4b: agent behavior and the healing loop (INTENT §3, §10)

- **Start with a short comparison** against Playwright's own healer (planner, generator, healer from `npx playwright init-agents`). It is basic: it ends with a passing or skipped test, so it can weaken a test to make it green.
- **Healing loop (decision D):** extend it with a verdict of **Fix, Ask or Flag**, using the decision contract and 5-check gate from the Fix It or Flag It harness (`speaking-session-demos/sessions/03-fix-it-or-flag-it`) as the reference. We copy the idea, not the code. Evidence comes from the target file and documented contracts; Jira is optional. The gate checks: no sleeps, not an app bug, passes 3 of 3, other tests kept, still catches known bugs (Sauce Demo's seeded defect accounts).
- **Two evidence cases:** a stale test is repaired with the expected behavior preserved; a real regression still fails and is escalated.
- **Also:** detect weakened assertions and added skips; mutation check on live sites by inverting an assertion or faulting a route with `page.route()`; verifier run on a seeded bad diff; dead-URL test; honesty test on Unknowns.
- **Exit:** L3-04 to L3-07 and L3-10 pass, with the must-pass items L3-05, L3-06, L3-07 shown by failing cases.

### v2 Phase 5: any-agent proof and scoring (INTENT §12.1, §14)

- **Do:** run the same first-run task in Claude Code, Codex, Cursor and Gemini; record what each did and where it failed. The README then carries a **support table** of the agents that passed, with no universal claim (decision A). Fix gaps in AGENTS.md or the checks, not with per-tool rules. Run all three checklists on the Mac and record results; a fresh-target proof is part of the must-pass list.
- **Agent boundary (decision B):** the agent stops at a ready diff on a branch and never opens a pull request unless the owner says so.
- **Exit:** must-pass items (L1-01, L1-03, L2-10, L2-11, L3-05, L3-06, L3-07 and the fresh-target proof) all pass, and each layer meets the 80% rule in section 4.

### v2 Phase 6: open-source readiness (INTENT §1, §12.2)

- **Do:** a clear first run in the README, plus CONTRIBUTING, SECURITY and issue and PR templates. Confirm the tracked `env-config/*.env` hold only public demo values. Clean this plan file before the repo goes public: remove the local path, the other project's name, the employer-policy question and "draft for review". Nothing else new.
- **Exit:** a person who has never seen the repo can clone it, run the baseline against their own app and understand the result from the README alone (the quickstart test from Phase 3, rerun).

## 6. Lean gate and working rules

Size baseline (measured Dec 4, before Phase 0): 1,526 lines of non-test TypeScript in page-objects, fixtures, helpers, scripts, types and config (1,536 counting all non-test TS); 29 markdown files; README 405 lines. These are starting points, not budgets. The owner sets any caps. README length is no longer a release criterion; the quickstart test is.

- Each phase ends with a short size report: files added, files removed, lines of non-test TypeScript, markdown file count, README length.
- A phase that grows these numbers says why in its report, and the owner decides.
- The only planned new documents are the standard open-source files in Phase 6, plus `LICENSE` in Phase 0.
- Prefer changing an existing file or script over adding one. The baseline reuses the existing audit and visual specs.
- Good examples are tagged entries in the target spec. Weak examples are eval fixtures. No new reference documents.

**Working rules for the implementing agent**

1. Read `docs/INTENT.md`, `docs/PLAN-V2.md` and `docs/LOG.md` first. Before any work, state which INTENT number it traces to. If none, stop and flag it.
2. State the whole shape of a multi-file change and verify load-bearing assumptions before editing (L-006).
3. Work on a branch the owner approves. Do not commit, push or open a PR unless asked.
4. Do not edit §7 files (`CORE_PRINCIPLES.md`, the guardrail scripts, CI, Docker, page-object and fixture conventions, the four configs) except where a phase names the change. Call each such change out in the PR.
5. Run the real checks and quote their output. If a check cannot run, say so under `Unknowns`; never write that it passed.
6. Record only agreed decisions in `docs/LOG.md` (L-005). Tick `docs/PLAN-LEDGER.md` only after verification.
7. A new Playwright project is not done until a CI job runs it (L-008). Before a shared-config or rename change, grep for the old name and re-run the affected suites (L-009).

## 7. Review brief for Codex, Cursor and Antigravity

Review this plan independently, in a fresh session, with read access to the repo at `~/Maneesh-Projects/testing-frameworks/playwright-ai-workbench` on main. Do not edit anything. Read `docs/INTENT.md` first; it is the final word. Return findings grouped as: must fix, should fix, nit. For each, cite the plan section and the INTENT number.

Check specifically:

1. **Drift.** Does every phase and checklist item trace to a real INTENT number? Flag anything that does not.
2. **Bloat.** Where does the plan add files, code or rules the intent does not need? Suggest what to cut or merge.
3. **Checkable.** Can each checklist item fail? Name any that would pass vacuously, or that depend on an agent's own claim.
4. **Gaps.** What does a complete, lean, open-source agentic Playwright framework need that is missing? Keep to things INTENT would accept.
5. **Order and risk.** Is the phase order safe? Which §7 files are touched, and is each change called out?
6. **Honesty.** Does the plan say clearly what was read and what was run? Flag any claim it cannot back up.
7. **Fit with your own tool.** Would your tool follow `AGENTS.md` for the first-run task? Say what failed, not what you assume.

## 8. Open decisions for the owner

- **Resolved Dec 4 (decisions A to G):** A no universal claim, support table; B agent never opens a PR unprompted; C must-pass list L1-01, L1-03, L2-10, L2-11, L3-05, L3-06, L3-07 plus fresh-target proof; D healing loop extended with Fix, Ask or Flag; E five known bugs fixed early; F complexity and file-size lint rules cut; G target files replace REGISTRY.md.
- **Lean caps.** Set hard limits on non-test TypeScript and markdown file count, or keep "report and justify" only.
- **BillPay OpenAPI spec.** Unverified. If none exists, L2-09 becomes "existing contract tests run from the target file".
- **Baseline browsers.** Chromium only, or also WebKit and Firefox? The current visual suite uses Chromium and WebKit.
- **SEO in the baseline?** INTENT §8 keeps SEO in Audit; §13 does not list it for the baseline.
- **Risk priority, RIMGEA, charters.** Not separately checked. Decide whether any needs its own item.
- **Accessibility filter.** Keep critical and serious only, or include moderate and minor.
- **Employer policy.** Confirm that publishing this personal project is allowed under your employer's outside-work and IP rules.
- **Credentials in target files.** Now a design choice: env var names only, never values. Confirm.
- **Later, not in this plan.** SSO, API-key LLM runner, cross-session memory and planning stay open in INTENT §10.

## 9. Review log (Codex and Antigravity, Dec 4)

Every repo claim in both reviews was checked against the code before acting.

- **Confirmed and fixed in this revision:** inflated test counts (section 2); audit and visual specs do not hardcode Sauce Demo pages (Phase 3 redesigned); accessibility filter is critical and serious only (section 2, Phase 3, L2-06); LCP defaults to 0 (early fix, L2-08); phase order would have broken the visual suite (target file now Phase 1, locators Phase 2); locator order omitted text and placeholder (Phase 2); §7 files not named per phase (each phase now lists them); MCP origins cannot be read from TypeScript (sync script plus `docs:check`, L2-03); L1-06 and L3-08 premises were wrong (rewritten as behavioral and Status-based); README quick-start broken; invented oracle in the defect ledger; verifier missing a Done section; license ISC.
- **Owner decisions applied:** A to G (section 8), including must-pass items, the Fix, Ask or Flag healing loop, and dropping complexity and file-size lint rules.
- **Not demonstrated:** the Husky hook blocking a bad commit (L1-09 is a test to run, not a claim).
- **Consistency pass done (revision 3):** section 3, section 4 and the coverage map agree.
- **Lesson proposed for LOG.md (needs owner approval):** a ledger entry must quote the command and its output.

## 10. Carry-forward tracker (single list, so nothing lives only in chat)

Update this list in the same commit as the work. An item is removed only when its check has passed and the output is quoted in the ledger.

| Item                                                                                                                                  | Found in           | Goes to                | Status                        |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ---------------------- | ----------------------------- |
| CLS defaults to 0 when not measured                                                                                                   | Phase 0 review     | Phase 3                | open                          |
| Done and stop rule must check each stage a skill covers                                                                               | Phase 0 verifier   | Phase 4a               | open                          |
| `AGENTS.md` still points to `docs/PLAN.md`                                                                                            | Phase 0 review     | Phase 4a               | open                          |
| Merge the verifier "Lean" row with "Complexity"                                                                                       | Phase 0 verifier   | Phase 1                | merged, awaiting ledger quote |
| Clean this plan file before the repo goes public                                                                                      | Phase 0 verifier   | Phase 6                | open                          |
| Not checked in Phase 0: Antigravity run, DEF-003 oracle choice                                                                        | Phase 0 verifier   | Phase 3 and Phase 5    | open                          |
| Docker compose visual service not run with the empty URL default (no Docker on the Mac)                                               | Phase 1            | before Phase 1 closes  | open                          |
| Antigravity explorer file tools not run                                                                                               | Phase 1            | Phase 5                | open                          |
| URL overrides in `.env` and `env-config/*.env` silently take precedence over target files and `TARGET`; warn when an override is used | Phase 1 verifier   | Phase 3                | open                          |
| Nothing reads the credential variables named in target files                                                                          | Phase 1            | Phase 3                | open                          |
| Confirm the browser allowlist blocks an unlisted origin in a fresh session                                                            | Phase 1 Intake run | Phase 4b               | open                          |
| `CORE_PRINCIPLES.md` commands table lacks `targets:sync` and `eval:targets` (file not named by Phase 1)                               | Phase 1            | Phase 4a               | open                          |
| L3-01 partial: the explorer must ask for origin confirmation itself                                                                   | Phase 1            | Phase 5                | open                          |
| Extend the target schema (DB-only, per-surface auth, Bearer or SSO, several accounts) when a target needs it                          | Phase 1 verifier   | when a target needs it | open                          |
| Limit: the schema cannot catch secrets in free text, URL queries or upper-case values                                                 | Phase 1 verifier   | Phase 4a               | open                          |
| `explore` skill still says "browser tools only"                                                                                       | Phase 1 verifier   | Phase 4a               | open                          |
| `billpay.target.ts` repeats the DELETE fact from `api.fixture.ts`                                                                     | Phase 1 verifier   | BillPay draft review   | open                          |
| No `specs/billpay.plan.md`: Intake confidence and live visit not recorded                                                             | Phase 1 verifier   | Phase 5                | open                          |
| `TARGET` applies to every suite, so `TARGET=<ui-only> npm test` fails on API                                                          | Phase 1 verifier   | Phase 3                | open                          |
| `README.md` lines 95 and 284 name `docs/PLAN.md` as the plan; point them at `docs/PLAN-V2.md`                                         | Phase 0 sync check | Phase 4a               | open                          |
| `docs/LOG.md` line 9 still says "workbook"                                                                                            | Phase 0 sync check | Phase 4a               | open                          |
