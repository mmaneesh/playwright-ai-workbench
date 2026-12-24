# Project Intent

Amended 2026-12-16 (statements brought up to date with the code; §1, §2, §3, §10); earlier 2026-12-09 (coverage map and deeper pass; §1); earlier 2026-12-08 (test limit for the first-time journey, and test data in Stage 3; §1, §4); earlier 2026-12-05 (frictionless first-time journey; §1, §2, §4, §7, §10); earlier 2026-12-04 (v2: baseline, engineering principles, done rubric)

This file records what this project is _for_, in plain language, so future
decisions can be checked against it instead of against whatever the process
happened to grow into. `docs/maintainers/BACKLOG.md` is the list of what is next (the v1 and v2 build plans are in git
history; the v2 layer checklists are kept in `docs/maintainers/ARCHIVE.md`); if a
plan and this file disagree, this file wins and the plan is wrong.

**Standing rule, not a one-time reminder**: every new piece of work - a file, a
decision, a feature - must trace back to a numbered item below. If it doesn't,
that is drift, and it gets flagged before proceeding, not after. This applies to
work proposed by an agent and to requests made by the user. Catching the drift
is the job, in both directions - see §9.

Written 2026-11-14. Supersedes any process description in `docs/templates/` or
`README.md` that conflicts with it.

---

## 1. What this repository is

An agentic QA repository. Someone brings their own LLM and points it at an
application, an API, or a database they own - not necessarily the ones already
in this repo - and the agent does what a good QA engineer does:

0. **Intake.** Before anything else, ask what's being tested: what it is, which
   surfaces apply (UI / API / DB, one or more), whether DB access actually
   exists, auth model and available accounts, constraints (shared/production
   data, rate limits), and scope for this pass. Answers are recorded, not
   assumed, and shape every stage after.
1. **Explore** the application and note every real observation - flows, issues,
   open questions, anything that comes out of actually looking at it.
2. Those observations are the **single source of truth** for everything after:
   scenarios, test cases, and test automation all derive from them, not from a
   separately-invented plan.
3. **Write scenarios** - what to check and why, risk-prioritized, each tied to a
   real finding.
4. **Write test cases** - concrete steps and expected results for each scenario,
   precise enough that writing the automation is a translation, not a design
   decision.
5. **Write test automation** - Playwright specs built from the test cases.
6. **Stop at a ready diff on a branch** for a human to review; open a PR only when
   the owner says so.

The repo also ships a small ready-made baseline (see §13), so a first run gives real results before any agent work.

The repository is open source under the MIT license.

A human is in the loop throughout, but only at points where a real decision is
being made - not at fixed checkpoints that exist regardless of whether there's
anything to decide.

This is not a generic Playwright boilerplate and it is not an enterprise QA
audit process with an AI attached to it (that's what it drifted into once
before - see §10). It is specifically: an agent-first pipeline that does
professional-grade QA work, lightly enough that bringing a fresh LLM to it and
getting real value on the first prompt is the actual bar, not an aspiration.

### The first-time journey (agreed 2026-12-05)

The five stages above stay the way to do deeper work. A newcomer gets a shorter
path on top of them. Owner-approved 2026-12-05. Built and run headless with Claude Code on public practice sites
(2026-12-06; v2 Phase 5.5 of the deleted `docs/maintainers/PLAN-V2.md`, in git history); the human
trial is still open.

1. The user asks how to get started.
2. The agent installs whatever is missing.
3. It asks plain questions in one go: the URL or API, what the app does, which
   part to test, UI / API / DB, how login works, and "are you allowed to test
   this?".
4. It handles login (below).
5. A short exploration.
6. It shows the expected results in plain words and waits for a yes.
7. It writes 3-5 tests by default, up to 10 (test limit below), runs them, and
   opens the report.
8. It shows the areas of the app (the plan's coverage map) in plain words, makes a
   deeper pass on the highest-priority untested area its first suggested next step,
   and offers to add, change or delete tests.

Rules for the journey:

- **A human still decides what merges.** The "yes" in step 6 is a real
  decision (§3): the user approves what "correct" means before any test encodes it.
- **Authorization.** The authorization question stays, and the answer is recorded
  in the target file as `originConfirmedOn`. The browser origin allowlist, the
  `targets:sync` step and the session restart are removed. **Trade-off:** what
  is lost is the configured list of origins the browser tool accepts for
  navigation, and the check that kept that list equal to the target files. The
  Playwright MCP documentation says `--allowed-origins` is not a security
  boundary and does not affect redirects, so it never blocked redirects and its
  removal does not change that. What remains is the user's recorded answer and
  the agent's instructions. Accepted by the owner for first-run simplicity.
- **Login.** Either continue as guest, or the user signs in by hand in a window
  and the agent's browser loads that saved session (this needs the browser
  tool's storage capability). Unattended test runs read credentials from `.env`.
  Credentials are never typed into chat. The agent never reads `.env` or saved
  session files. Passwords must not appear in reports.
- **Limits.** SSO and one-time codes work for exploration only; unattended runs
  are not supported for them. One saved session per app. API key settings come
  from each target file. A saved session carries cookies and localStorage, not
  sessionStorage (evidence below).
- **Test limit** (2026-12-08). One behaviour per test. 3-5 tests by default; up to
  10 only when the user asks for thorough coverage and says yes once, in plain
  words. No unlimited option. The number of expected-result statements follows the
  same limit. The limit applies to the quick first pass only, not to the deeper pass.
- **Coverage map and deeper pass** (2026-12-09). Every plan carries a coverage map: one
  row per area, with status (not explored, explored, tested), in or out of this pass,
  and its risks and scenarios (`specs/TEMPLATE.md`). A plan cannot say Done while an
  area in this pass is not tested, and every risk has a scenario or a stated reason
  (`npm run docs:check`). The agent lists every area, the user picks one, and it asks what is next after
  each. The deeper pass runs the five stages for one area at a time,
  with one yes on its risk list.
- **Changing tests.** Add, change and delete each have a path. An intentional app
  change is accepted only after the user sees the old and the new expectation
  and says yes.
- **Test data.** The agent asks what may be created, uses unique values, and
  cleans up in fixtures where the app allows; where it does not, it says so.
- **Returning.** On return the agent says what is done and what is next.
- **Results** are checked without the user typing terminal commands.
- **Setup** works without Google Chrome installed.
- **URLs and secrets.** Web and API addresses live in target files, per
  environment; environment files and `.env` hold only secrets, and a blank
  example file ships.
- **Environments.** Environments (owner decision 2026-12-05; folder name `env-config/` is a recommendation, not confirmed): one git-ignored file per environment (e.g. `stg.env`, `preview.env`; any name), same keys, different values, chosen by name (`ENV=<name>`), loaded directly and never copied over `.env`. The run prints which environment it uses; an unknown name stops with a plain message listing the files found. Web and API addresses per environment live in the target file (committed, not secrets); no URL setting may override the target file silently. Only a blank example file is committed; demo values move with the demo apps into `examples/`. Each environment has its own saved sign-in session. CI takes logins from GitHub secrets per environment, named as in the target file; the agent tells the user which secrets to add and never adds them. The old `env-config/` files and `env:config` are deleted only after two environments are shown to work.
- **Agents.** All supported agents stay. The journey is built and tested with
  Claude Code first; earlier Codex and Antigravity results apply to the old
  journey. Journey instructions must not rely on one agent's features (§12.1).

Evidence (2026-12-05): `@playwright/mcp` 0.0.83 loaded a hand-saved session on
Sauce Demo in Claude Code with no restart (cookies and localStorage; sessionStorage
is not carried). Without Chrome installed, `--browser chrome` fails.

## 2. App / API / DB agnosticism

The pipeline in §1 must work for whatever a user brings, not just the targets
already exercised in this repo (Sauce Demo, the BillPay practice API). This is a
structural requirement, not a hope:

- **The process layer never names a specific target.** `AGENTS.md`,
  `CORE_PRINCIPLES.md`, every agent and skill definition - none of them may
  contain an application name, an account, a URL, a schema, or any other
  per-target fact. Checked today by grep, zero hits confirmed on 2026-11-14;
  `npm run docs:check` checks it.
- **Stage 0 (Intake) is where per-target facts enter the pipeline**, and they
  live only in that target's own files (its spec file, its page objects, its
  test data) - never written back into the shared process layer. This is the
  same single-owner-per-fact principle already agreed for everything else,
  applied to "which app this is."
- **A target's declared surfaces (§0) gate which test layers exist for it.** A
  target gets a `tests/db/` presence only if intake confirmed real DB access -
  not by default, and not because the folder exists in this repo already.
- **"Bring your own LLM" (§1) currently means a coding agent** (Claude Code, Codex, Cursor, Gemini); our own model calls with API keys are a later extension, out of scope now.
- **The heuristics in §5 (SFDIPOT, the oracles, the tours) are universal by
  construction** - they describe how to look at _any_ product, not this one.
  That's why they survive unchanged; nothing about them is Sauce-Demo-shaped.
- **Sauce Demo and the BillPay API are example targets and demo material**; the process layer still never names them.
- **They move into `examples/`, each self-contained, with their own target files** (decided 2026-12-05; replaces "they stay where they are for now"). A user's own files stay where they are today (`specs/`, `tests/ui`, `tests/api`). The examples never run with a user's own tests, but still run on request and in this repository's CI. The move touches paths, CI and Docker that §7 protects, so §7 now names what may change.

## 3. What "truly agentic" means here

- **A human checkpoint exists because there's a real decision to make** - low
  confidence, genuine ambiguity, a destructive or shared-state change - not
  because a fixed phase boundary says so. A checkpoint that fires every time,
  whether or not anything is actually uncertain, is not a safety mechanism; it's
  a step that stops getting checked. (Proven once already: all 6 phase sign-offs
  in the old, now-retired Sauce Demo workbook stayed `Draft` from the day they were
  written - the gate was never once honored.)
- **One record per fact.** A scenario is described once, not fanned across a
  Risk Register, a Test Techniques table, a Scenario Catalog, an Automation
  Decision table, and a Scenario-to-Test Mapping that all have to independently
  agree.
- **Guardrails and heuristics travel with the agent that needs them**, inline,
  not as a separate document the agent is told to "go read first" and might not.
- **Isolation (a dedicated agent with restricted tools) is used only where it
  earns its keep** - the explorer agent is real and correct (browser tools only,
  cannot write test code); a verifier/PR-review agent with read-only tools
  belongs here too: the verifier.
- **Evals are concrete and pinned to known truth**, not a generic framework.
  Small, specific, falsifiable - see §4 and §10.
- **Every stage has a Definition of Done and a stop condition** - see §4. A
  stage either completes, or stops with a precise, actionable reason why not.
  The failure mode being guarded against is silent, unexplained partial work -
  not an agent that occasionally has to ask a human something (that is bounded
  autonomy working as intended, not a failure).
- **A stage proves it met its Done criteria by reporting a confidence score
  against them, not by asserting "done."** Rubric in
  `docs/templates/README.md`. `Confidence >= 8` and `Unknowns: none` is the
  only combination that counts as done without flagging for review -
  anything else is that stage's stop condition, made visible instead of left
  to prose a reviewer might skim past.

## 4. Definition of Done, per stage

Every stage below also reports a confidence score against its own Done
criteria, using the rubric in `docs/templates/README.md` - omitted per stage
here to avoid repeating it six times. `Confidence >= 8` and `Unknowns: none`
is what "Done" actually means; anything less is that stage's own
stop-and-ask condition made visible.

### Stage 0 - Intake

**Done when**: what's being tested, its surfaces, auth model, constraints, and
this pass's scope are all answered and recorded.
**Stop and ask when**: the user hasn't said enough to proceed - ask the specific
missing question, don't assume a default scope.

### Stage 1 - Explore

**Done when**: all 7 SFDIPOT dimensions touched, all 3 tours run (or marked N/A
with a reason), all 11 oracles evaluated (Pass or a logged finding, none left
blank), and every finding traces to a live observation, not an inference.
**Stop and ask when**: the target can't be reached (auth blocked, env down,
missing credentials) - report the blocker; never present a partial pass as
complete.

### Stage 2 - Scenarios

**Done when**: every risk-bearing finding has a scenario, a charter, or an
explicit "Not covered" with a reason; every scenario carries risk, priority
(Likelihood x Impact -> P0/P1/P2), technique, oracle, and a decision; no entity
is happy-path-only without a stated reason why not.
**Stop and ask when**: a risk can't be prioritized without information only the
user has (business priority, legal weight) - name the specific unknown.

### Stage 3 - Test cases

**Done when**: every "Automate" scenario has concrete steps and expected results
at the user level; every test case traces to exactly one scenario ID; every data
value is concrete, not a placeholder. For a value the app owns and may change, a
stated relationship counts as concrete.
**Stop and ask when**: an expected result can't be determined from the live
target or a documented contract - report the gap, never invent the outcome.

### Stage 4 - Test automation

**Done when**: every test case has a matching Playwright spec following
`CORE_PRINCIPLES.md`; `npm run check` passes; the test runs green against the
real target, or fails exactly as expected for a known defect (`test.fail()`);
self-reviewed against every guardrail relevant to the files touched.
**Stop and ask when**: a test can't be made deterministic because of something
real in the target or environment - report the flake pattern; never mask it
with a retry or a sleep.
**One exception** (`D-030`): a payment the app declined with `BANK_DECLINED` may
be paid again, at most 3 attempts, each decline recorded, with the defect on file
(`DEF-005`). Amended 2026-12-15: one retry only (2 attempts), each decline annotated
on the test, a second decline fails it.

### Stage 5 - PR review (the verifier agent)

**Done when**: the diff is checked against every guardrail relevant to the
paths it touches; `npm run check` plus the affected specs actually ran with
real output quoted; a recommended verdict is given, citing the specific
guardrail or scenario it's based on.
**Stop and ask when**: a check can't run (missing env var, broken branch) -
report that exactly; never approve on the assumption it would have passed. The
merge decision itself is always the human's, never the agent's.

### The first-time journey

**Done when**: the user has seen expected results in plain words and said yes,
3-5 tests by default (up to 10, §1 test limit) ran against the real target and
the report was opened, and the user
was offered add, change and delete. Reported with the same confidence block as a stage.
**Stop and ask when**: the user has not confirmed they may test the target;
login needs SSO or a one-time code for an unattended run (explain the
limit); or the expected result is not agreed. Never write a test before the yes.

### One level up - when is a target done?

Since "test everything" is an infinite goal, a target is done **for its
declared scope (Stage 0)** when every P0/P1 scenario is automated and green,
every defect found is logged, and anything explicitly out of scope is named
with a reason - not silently absent.

## 5. What must survive, unchanged in substance

Real quality-engineering tools, not ceremony. The redesign keeps every one of
them - only their _container_ changes, from a 285-line template with 12 numbered
subsections to a compact checklist the explorer carries inline:

- **SFDIPOT** - the 7-dimension coverage model (Structure, Function, Data,
  Interfaces, Platform, Operations, Time).
- **FEW HICCUPPS** - all 11 named oracles (Familiar problems, Explainability,
  World, History, Image, Comparable products, Claims, User expectations,
  Product consistency, Purpose, Statutes and standards), each with its one-line
  test. Every exploration checks against all 11; none get skipped.
- **The 3 exploratory tours** - Business District, Skeptical Customer, Saboteur.
- **Risk-based prioritization** - Likelihood x Impact -> P0/P1/P2, one line per
  scenario, not a separate cross-referenced table.
- **RIMGEA defect rigor** (Replicate, Isolate, Maximize, Generalize, Externalize,
  And state it plainly) - kept in full for real, non-trivial defects. A
  seeded/accepted defect that exists purely to prove the suite can detect a
  defect class gets a one-line table row instead - depth proportionate to
  whether a human actually needs to act on it.
- **Exploratory charters** (`CH-nnn`) - timeboxed, scoped follow-up exploration.
- **Guardrail rules** - every one survives, attached directly to the agent/skill that needs
  it instead of floating in a document that agent is told to go read.

## 6. What gets cut

Ceremony that added process weight without adding decision quality, proven by
this repo's own history, not asserted:

- The 6-phase Draft -> Approved sign-off gate (0/6 ever honored).
- The `<!-- HANDOFF N->M -->` block mechanism.
- The five-table-per-scenario fan-out, in favor of one entry per scenario in one
  living spec file.
- Mandating the full RIMGEA write-up for every defect regardless of severity.
- Duplicated content living in two files at once (one fact, one owner, per
  `D-002` - which the project already agreed to and didn't follow).

## 7. What must stay exactly as it is today

Not part of this redesign at all - genuinely good, already lean, not duplicated.
**Amended 2026-12-05:** the journey (§1) moves the example apps and removes some
setup, so the items below that name paths, CI, Docker, configs, the origin rules
or the commands table may change in location or wording **for that reason only**.
Guardrail rules do not get weaker: every rule in `scripts/guardrails/check-rules.ts`
and every `docs:check` rule except the origin-allowlist and origin-sync rules
(which guard a mechanism that is removed, with the trade-off stated in §1)
stays at least as strict, and `npm run check` stays the gate.

- `CORE_PRINCIPLES.md` (code standards, guardrails, commands, naming, folder
  structure) and its mechanical enforcement via `npm run check`. May change: the
  commands table and folder structure (`targets:sync` removed; `env:config` replaced by named environment files once two are proven,
  `examples/` added). Code standards and guardrails may not.
- The guardrail and docs checker scripts (`scripts/guardrails/*`). May change:
  only the removal of the origin-allowlist and origin-sync checks.
- The CI matrix, Docker setup, page-object/fixture conventions, Zod-typed API
  contracts. May change: file paths and job paths for the example apps; every
  job still runs (`L-008`) and the conventions stay.
- `docs/maintainers/LOG.md` (the `D-nnn`/`L-nnn` decision and lesson log) - bounded,
  single-owner-per-fact, genuinely useful memory.
- The thin-skill-points-at-the-real-thing pattern (`D-003`) - the mechanism is
  right; only what it points at changes shape.
- The four separate suite configs (ui, api, visual, audit), kept separate for separation of concerns. May change: where they point.

## 8. Test breadth to keep

Independent of the process redesign, and per §2 gated by what Stage 0 actually
confirms for a given target - `tests/` keeps its suite structure:

- **UI** - exists, built out (Sauce Demo).
- **API** - exists, built out (BillPay practice API), with per-run data
  isolation.
- **Visual Regression** - exists, built out (Sauce Demo, Phase 4 of the shipped v1 plan, in git history,
  2026-11-14): 5 scenarios across 3 viewports, committed Docker-generated
  baselines, verified in CI.
- **Audit** (accessibility, Core Web Vitals, SEO) - exists, built out.
- **Database** - aspirational for the targets in this repo today (neither
  exposes real DB access), but the _pipeline_ must support a DB-accessible
  target when one is brought (§2). Not "to be built" speculatively; built the
  first time Stage 0 confirms a target that has one.

## 9. Guarding against drift

This file exists because the project drifted once already (§10) without anyone
flagging it until the cost was visible. The rule going forward:

- Before starting any new work, check it against a numbered item above. If it
  doesn't trace to one, say so and ask whether to do the work anyway (and update
  this file) or skip it - don't just proceed.
- This applies symmetrically. A request - from the user or from anywhere else -
  that doesn't trace to this file gets the same flag, not silent compliance.
- "We should finish this today" is not, by itself, permission to skip the check
  above. Moving fast and staying grounded are not in tension; drift happens
  quietly, not from a single big leap.

## 10. Still open

Not blocking today's build, but not resolved either - revisit, don't ignore:

- **Planning / decomposition as a tracked mechanism.** Stage 0 now shapes scope
  up front, but there's no explicit "the agent maintains a visible plan and
  re-plans when exploration finds something new" behavior defined yet.
- **Memory across sessions.** The spec file is solid within-run memory; the plan's coverage map (§1) records what is covered and what is left, but nothing yet resumes from it on its own.
- **Self-correction / healing** (built since: the `heal` skill). Stage 4's "stop and ask" covers a test that
  can't be made deterministic, but there's no designed loop for "a previously
  green test just failed - diagnose, fix, or escalate" distinct from writing a
  new test the first time.
- **Verification of goal, beyond two narrow evals.** Phase 3 of the shipped v1 plan, in git history, covers
  the guardrail-checker eval and the explorer eval; scenario-quality and
  test-case-quality had no eval (built since: `scripts/evals/`).

**This round**

- In scope: scenario-quality and test-case-quality evals.
- In scope: the loop for diagnosing a previously-green test that now fails.
- Still open: planning/decomposition and cross-session memory.

**Dropped or limited by the 2026-12-05 journey (§1)**

- Environments are changed, not dropped: see §1 "Environments" (named files chosen by `ENV=<name>`; unproven until two environments run).
- SSO and one-time codes: exploration only, no unattended runs.

## 11. How we got here

Phase 1 (foundations: `CORE_PRINCIPLES.md`, configs, guardrails, directory
structure) was built lean and correct, and stayed that way. The 6-phase workbook
process built after it grew into enterprise QA-audit ceremony that was never
actually followed (proof in §3) and produced a roughly 2.5:1 ratio of
documentation to test code on every real change. This file exists so that
drift doesn't repeat silently a second time.

## 12. Engineering principles

Numbered so later work can trace to them.

1. **Agentic**: works with any coding agent; no rule depends on one tool's hooks; anything that must be enforced is enforced by `npm run check`.
2. **Lean**: nothing is added unless it traces to an INTENT item; one owner per fact; if a script can check a rule, a script checks it.
3. **Simple code**: KISS, DRY, YAGNI; composition over inheritance (`D-024`).
4. **Locators**: role, then label, then text/placeholder, then the configured test-id attribute, then a stable unique id or `data-*` as a last resort; never XPath or CSS chains; each step below the first needs a one-line reason as a comment on the locator; `CORE_PRINCIPLES.md` owns the detail.
5. **Playwright practices**: web-first assertions, no fixed waits, independent tests, auth through a setup project, no assertions in page objects.
6. **It runs**: CI works and is verified; Docker must work too, but CI does not build it, so it is checked by hand; a new project is not done until a CI job runs it (`L-008`); every pull request and every merge to `main` runs the full suite.

## 13. Baseline (ready-made tests)

### Target file

- One small target file per app, produced by Stage 0 Intake (URL, login, key pages, which surfaces apply).
- It is the single record of the intake answers; both the agent and the baseline read it.

### What runs

- The baseline reads the target file and runs smoke, accessibility (WCAG 2.1/2.2), visual, web performance, and API checks when an API spec exists.

### Limits

- It is a starting point, not full coverage; the agent pipeline builds on it.
- It names no specific app (§2).

## 14. How we know it is done

### Layers

Judged per layer, never averaged:

1. Rulebook and enforcement.
2. Baseline.
3. Agentic pipeline.

### Checklists

- Each layer has a pass/fail checklist.
- Every item traces to an INTENT item and is actually run on the owner's Mac.
- No invented scores.
- The checklists are written in the planning phase. The v2 checklists (L1-xx, L2-xx, L3-xx, with the must-pass items) and the Phase 5 results are kept in `docs/maintainers/ARCHIVE.md`.
- Stage confidence (§3, §4) is an agent's self-report that one stage met its Done criteria. It is not a layer score. A layer passes only on its measured checklist.

### Bar

- Every must-pass item (marked MP in the active plan's checklists) passes.
- At least 80% of each layer's remaining items pass.
