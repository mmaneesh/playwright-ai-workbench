# <Target>: Test Plan

Copy this file to `specs/<target>.plan.md` for a new target. One file per
target - with the target file, the source of truth for Stages 0 through 3
(`docs/INTENT.md` §1, §4). Delete this comment block once filled.

Vocabulary (IDs, priority math, SFDIPOT, the tours, the 11 oracles, test
techniques, automation-decision scoring, defect severity/status) lives once in
`docs/templates/README.md` - reference it, never restate it here.

---

## Stage 0 - Intake

Recorded in `specs/<target>.target.ts`, not here.

## Context

- **Core value proposition**:
- **Key personas / stakeholders**:
- **Top risks to product value**:

## Scenarios

One entry per scenario. Each carries risk, priority, technique and oracle
inline - no separate Risk Register or Scenario Catalog table (`docs/INTENT.md` §3).

### SC-001 - <intent, plain language>

- Risk: `R-001` (<failure mode, for whom>) · Priority: `P0` (Impact x Likelihood)
- Technique: <from the catalog> · Oracle: <from the 11>
- Preconditions: <auth state, seed data, isolation needs>
- Test case:
  1. <concrete user-level step> -> expect: <concrete observable outcome>
  2. <next step> -> expect: <outcome>
- Decision: `Automate` | `Charter` | `Not covered` (<reason if not Automate>)
- Spec: `tests/<layer>/<target>/<file>.spec.ts` (filled once Stage 4 is done)
- If a known defect applies: DEFECT (`DEF-001`, `<status>`): <one-line summary>

## Exploratory charters (open)

- `CH-001`: <area> - <timebox> - to discover: <what>

## Not covered

| Item | Reason | Revisit when |
| :--- | :----- | :----------- |

## Confidence Log

One dated entry per stage, written by the agent that did the work - the
rubric is defined once in `docs/templates/README.md`. `npm run docs:check`
verifies each entry has all four fields, `Confidence` as an integer 1-10, and
rejects `Done` below 8 or with unknowns.

- A rerun of a stage replaces its entry in place; entries stay in stage order.
- Unknowns lists what this stage was meant to check but did not, including checks
  not yet run and unexplained failures. An item deliberately "Not covered" with a
  reason stays in that table and is not an Unknown.
- Read the entry back from the file before reporting it; report what the file says.

### <YYYY-MM-DD> - Stage <N> - <Explore | Scenarios | Test cases | Test automation>

- Status: <Done | Needs review>
- Confidence: <1-10>
- Unknowns: <specific list, or "none">
- Rationale: <one line per factor that applied>
