# Playwright AI Workbench: Agent Entry Point

An agentic QA repository (`docs/INTENT.md` §1). Bring any application, API, or
database and any LLM: the agent does what a good QA engineer does - intake,
explore, scenario, test case, automate, review - with a human in the loop only
where a real decision is being made.

## Everyday requests

- A request to add, change, delete, run or review a test, a test that fails
  because the app changed, or "where was I": use the `change` skill
  (`.agents/skills/change/SKILL.md`) BEFORE any file is touched.
- What a test checks is never changed, and a test is never deleted, before the
  user has seen it and said yes. Fixing a wrong step or locator in a test you
  just wrote needs no yes, but say what you changed.

## Rules that cannot wait

- The decision layer stays with the human. Agents recommend; a human decides
  the merge. (D-017)
- Every fact has one owner. Reference it; do not copy it. (D-002)
- Agents (not skills) exist only where isolation or restricted permissions
  earn their keep: `explorer` and `verifier`. (D-004)
- Skills stay thin and point at the real thing - no rules duplicated into a
  skill that live elsewhere. (D-003)
- `npm run check` is the real gate for every agent, on any platform - a
  pre-edit hook only sees direct file edits. (L-003)
- Record only what has been agreed. Discussion is not a decision. (L-005)
- Plan the whole shape of a change and verify load-bearing assumptions before
  writing multi-file code - never discover them via a failed run. (L-006)
- Evidence runs are clean: never edit code while reporting a run as evidence.
  (D-016)
- Every stage has a Definition of Done and a stop condition
  (`docs/INTENT.md` §4). Complete the goal, or stop with a precise, actionable
  reason why not - never trail off with silent, unexplained partial work.
- The process layer (this file, `CORE_PRINCIPLES.md`, every agent and skill)
  must never name a specific target - checked by `npm run docs:check`
  (`docs/INTENT.md` §2).

## First-time users

For "how do I get started?" and similar, follow `.agents/skills/start/SKILL.md`.

## How every step ends

First give the results, and anything another rule says the user must be told, in
plain words. Then close with this block, in plain words: no skill or stage names,
and say "areas of your app", not "coverage map":

- **Done**: what was done, in at most 2 lines.
- **Found**: what the results show, or what the plan's coverage map now says
  (the areas, each not explored, explored or tested).
- **Next and why**: an ordered list of at most 3 next steps, one line each, each
  written as what you will do and what it produces (for example "writes 4 tests and
  runs them", or "only looks at the app, writes no tests"). Step 1 is the highest-priority area of the coverage map
  that is not Tested; the others, most useful first.
- **How**: any clear sign-off ("go", "proceed", "go ahead", "do it") starts
  step 1, and a number or the step's name picks another. If step 1 first needs a yes
  (a risk list, or changing or deleting a test, or adding a `knownDefects` entry), say
  what it is for in plain words and ask for it; a sign-off to start the step is not that
  yes. If nothing is waiting, say so. Add one line listing what else the user can ask for,
  each in a few words: add, change or delete a test, run the tests again, open the report.
- **Based on**: the risk or check behind step 1, in plain words.

No filler. For a web app, while the audit has not run, or has failures not yet
recorded, one of the 3 steps says so: not the first unless the user asked about
accessibility or speed, and dropped once the user declines it.

A fixed verdict format stays as it is.

Only when tests were written or run in this step, for a web app, add after that,
marked "optional, if you want to run these yourself" (each with a few plain words
saying what it runs; name filled in; leave out what cannot run yet; files named `*.authenticated.spec.ts` also need
`--project=chromium-authenticated`; after an audit the report command is
`npm run report -- playwright-report/audit`; a report stays open until Ctrl+C):

```sh
TARGET=<name> npm run test:ui -- --project=chromium
npm run report
TARGET=<name> npm run test:audit
```

## Where things live

- `docs/INTENT.md`: what this project is for and why - the final word if anything
  here conflicts with it.
- `docs/maintainers/PLAN-V2.md`: the concrete, phased build plan derived from `docs/INTENT.md`.
- `docs/maintainers/PLAN-LEDGER.md`: progress against that plan, one checkbox per item,
  struck through only once verified. Update it in the same commit as the
  work - a checklist that falls behind is worse than none, because a reader
  has no sign that it's lying.
- `CORE_PRINCIPLES.md`: code standards, guardrails, commands, folder structure.
- `docs/templates/README.md`: shared vocabulary (IDs, priority, SFDIPOT, the
  tours, the 11 oracles, test techniques, defect severity/status).
- `specs/<target>.target.ts`: that target's Stage 0 Intake answers.
- `specs/<target>.plan.md`: the one living file per target - Stages 0-3.
- `docs/targets/<target>-defects.md`: that target's defect ledger.
- `docs/LOG.md`: framework-wide decisions (`D-nnn`) and lessons (`L-nnn`).

## Commands

See `CORE_PRINCIPLES.md` section 1. Before marking any work complete, format only
the files you changed (`npx prettier --write <files>`), then run `npm run check`.
If formatting changes a test after its run, run it again (D-016).

## Tool-specific notes

`CLAUDE.md` and `GEMINI.md` are short stubs. Skills live in `.agents/skills/`;
`.claude/skills/` is a generated copy (`npm run skills:sync`). Agents live in
`.agents/agents/` and `.claude/agents/` - bodies must stay identical; only the
tool-name frontmatter differs per platform.
