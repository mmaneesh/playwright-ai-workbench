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

## Risks

One row per risk, with an ID (`R-nnn`). Scenarios cite these IDs.

| Risk ID | Failure mode (for whom) | Likelihood | Impact | Priority |
| :------ | :---------------------- | :--------- | :----- | :------- |

## Coverage map

One row per area of the app: the single place that says what is explored and
tested. Update it whenever a stage changes an area.

| Area   | Status                             | Pass      | Risks        | Scenarios     |
| :----- | :--------------------------------- | :-------- | :----------- | :------------ |
| <area> | Not explored \| Explored \| Tested | In \| Out | `R-001` or - | `SC-001` or - |

- Status is `Not explored`, `Explored` or `Tested` (a passing test exists).
- List an area for every item in the app's main navigation and every flow the user
  named, not only the ones looked at (for an API, for every resource family). Areas outside the chosen part are rows marked
  `Out` and `Not explored`. A map with only tested rows is incomplete.
- The Risks and Scenarios cells hold comma-separated IDs (for example `R-001`, `R-002`),
  never space-separated, or `-`.
- Pass is `In` or `Out` for the current pass. Rows that are `Out` give the reason
  under "Not covered".
- Every risk has a scenario, or a line `Not covered: R-nnn, <reason>`. Such a line is fine
  before scenarios exist (Stage 2 not yet run): one line per risk, never a range such as
  "R-001 to R-006".
- `npm run docs:check` fails a plan with no map or a malformed one, a risk with
  neither a scenario nor a reason, and any Confidence Log entry that says
  `Done` or `Unknowns: none` while an `In` row is not `Tested`.

## Depth record

One row per area that is `In` and `Explored` or `Tested`. Each of the four groups
(`docs/templates/README.md`, "Depth checklist") is `Tried`, optionally followed by what
was tried, or `Not tried: <reason>`. A `Tried` cell names what it rests on: a scenario ID
or a file in `docs/targets/evidence/`, e.g. `Tried: SC-007`. The Area text in each row must match the Coverage
map row's Area text exactly.

| Area   | Positive      | Negative      | Edge                | Failure             |
| :----- | :------------ | :------------ | :------------------ | :------------------ |
| <area> | Tried: SC-001 | Tried: SC-002 | Not tried: <reason> | Not tried: <reason> |

- `npm run docs:check` fails an `In` area that is `Explored` or `Tested` with no row,
  or a row with a group that is neither `Tried` nor `Not tried: <reason>`, or a `Tried` that
  names no scenario in the plan and no existing evidence file.

## Scenarios

One entry per scenario. Each carries risk, priority, technique and oracle
inline - no separate Risk Register or Scenario Catalog table (`docs/INTENT.md` §3).

### SC-001 - <intent, plain language>

- Risk: `R-001` (<failure mode, for whom>) · Priority: `P0` (Impact x Likelihood)
- Technique: <from the catalog> · Oracle: <from the 11>
- Preconditions: <auth state, seed data, isolation needs>
- Test case: 1) <concrete user-level step> -> expect: <concrete observable outcome> 2) <next step> -> expect: <outcome>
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
rejects `Done` below 8 or with unknowns, and `Done` while the coverage map
has an `In` row that is not `Tested`.

- A rerun of a stage replaces its entry in place; entries stay in stage order.
- A Stage 1 entry stays `Needs review` while any `In` area is not `Tested`; that is
  expected, not a failure.
- Unknowns lists what this stage was meant to check but did not, including checks
  not yet run and unexplained failures. An item deliberately "Not covered" with a
  reason stays in that table and is not an Unknown.
- Read the entry back from the file before reporting it; report what the file says.

### <YYYY-MM-DD> - Stage <N> - <Explore | Scenarios | Test cases | Test automation>

- Status: <Done | Needs review>
- Confidence: <1-10>
- Unknowns: <specific list, or "none">
- Rationale: <one line per factor that applied>
