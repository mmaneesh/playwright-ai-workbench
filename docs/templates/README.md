# Shared QA Vocabulary

Single source for the terms, IDs, and scoring used across every target's spec
file (`specs/<target>.plan.md`) and defect ledger. Referenced, never restated -
per `docs/INTENT.md` §3, a fact lives here once.

## IDs

`R-nnn` risk, `SC-nnn` functional or API scenario, `VIS-nnn` visual scenario,
`AUD-nnn` audit scenario, `CH-nnn` exploratory charter, `DEF-nnn` defect,
`D-nnn` decision, `L-nnn` lesson. IDs are never reused. Decisions and lessons
belong to `docs/maintainers/LOG.md`; everything else belongs to the target's own spec file
or defect ledger.

## Priority

| Priority | Tag           | Meaning                                                    |
| :------- | :------------ | :--------------------------------------------------------- |
| `P0`     | `@smoke`      | Core revenue, identity or discovery path. Blocks the build |
| `P1`     | `@regression` | Secondary workflows, validation, state changes             |
| `P2`     | `@edge`       | Boundaries, hostile input, persistence, empty states       |

Derive priority from likelihood and impact (`H`, `M`, `L`). Overriding it needs
a one-line reason.

| Impact \ Likelihood | H    | M    | L    |
| :------------------ | :--- | :--- | :--- |
| H                   | `P0` | `P0` | `P1` |
| M                   | `P1` | `P2` | `P2` |
| L                   | `P2` | `P2` | `P2` |

## Test level

`UI`, `API`, `Visual`, `Audit`, `DB` (only for a target where Stage 0 Intake
confirmed real database access - see `docs/INTENT.md` §2).

## SFDIPOT - product coverage model

Used during exploration to guarantee no blind spot. Seven dimensions:

| Dimension          | What it models                                                                              |
| :----------------- | :------------------------------------------------------------------------------------------ |
| **S** - Structure  | The physical product: DOM/UI hierarchy, components, bundles, assets, or a service's modules |
| **F** - Function   | What the product does: search, filtering, calculations, auth, error rules                   |
| **D** - Data       | What it processes or persists: inputs, storage, cookies, stored records                     |
| **I** - Interfaces | Every conduit to the product: UI controls, APIs, URL routing, CLIs                          |
| **P** - Platform   | What it depends on: browser engine, OS, viewport, external services, DB engine              |
| **O** - Operations | How it's used and abused: personas, reloads, back button, saboteurs                         |
| **T** - Time       | Any product/time relationship: hydration, debounce, races, animation, async jobs            |

## Exploratory tours

1. **Business District** - end-to-end traversal of the core user/API path.
2. **Skeptical Customer** - cross-check calculations, totals, sort order, counts.
3. **Saboteur** - boundary values (`0`, `-1`, very large), hostile strings
   (`%%%`, `<script>`), empty submissions, rapid double-clicks, URL/param
   tampering.

## Depth checklist (every area explored)

Every area gets these four groups. Each is recorded in the plan's "Depth record" as
`Tried: <SC-nnn or evidence file>` or `Not tried: <reason>`; "not applicable" is a reason, silence is not. `docs:check` verifies the scenario or file exists.

- **Positive**: the intended flow works with typical valid input, and the result is
  what a user would expect.
- **Negative**: invalid, empty, wrong-type, too-long and hostile input; the app refuses
  it with a message the user can act on.
- **Edge**: zero, one and many; limits just inside and outside; unusual characters;
  double-clicks; refresh and back mid-flow; a small screen; signed out; keyboard only.
  For any field or request that takes input, try: empty, whitespace only, very long,
  boundary values (min, max, one past), invalid type or format, special characters, and
  submitting twice (double-submit); for an API, also: missing required field, extra
  unknown field, wrong content type, and a repeated request.
- **Failure**: a request that fails (4xx, 5xx), a slow response, the network going
  offline, an expired session. The app says what happened and recovers. "Makes no
  request" means no request to the app's own origin; third-party calls the app makes
  itself (telemetry, fonts) do not count as the area's own and are logged as sweep
  findings. The reason text in the `Not tried: <reason>` cell is where a failure-group
  finding is recorded; there is no extra column.

When an area makes no request of its own (for example sign-in done in the browser),
record the failure group as `Not tried: makes no request` and say so as the finding;
offline and 4xx/5xx use `browser_network_state_set` and `browser_route`.

The techniques table below says how to pick the inputs for each group.

## Per-page sweep (every page opened, including one you only landed on)

Read the console and the failed requests. Tab through the page: focus is visible and
there is no trap. Images have alt text and controls have names. For a signed-in page,
check cookies (`Secure`, `HttpOnly`, `SameSite`) and the response's security headers. Read
the headers with `browser_network_request` (one request's details, by its number from
`browser_network_requests`); when a static host answers a page's own address with 404
(the target file's `expectStatus` says so), read headers and cookies from the document
response the page was actually loaded from and record the status they came from; read a cookie's flags with `browser_cookie_get` (by name;
`browser_cookie_list` shows no flags). `document.cookie` cannot see `HttpOnly` cookies.
Each finding names the page, the steps, what was seen and where the proof is (a
screenshot, a console line or a request; a screenshot is saved as the explorer file
says); if it cannot be repeated on a second fresh
load it is an observation, not a defect.

## Oracles (`FEW HICCUPPS`)

Evaluate every exploration against all 11, UI or API alike - these are
general consistency heuristics, not UI-specific checks. Two rows below
(`Image`, `Comparable products`) previously narrowed the real definition
down to a UI-only example; corrected here to what the oracle actually
means, which was agnostic all along. None get skipped.

| Oracle                 | What it evaluates                                                                                                                                                                                                 |
| :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Familiar problems      | Classic traps: floating-point rounding, off-by-one, `NaN`, `undefined`, `[object Object]`                                                                                                                         |
| Explainability         | State changes and errors are understandable - no silent failures or mysterious resets                                                                                                                             |
| World                  | Real-world domain rules hold (no negative quantities, no `$0.00` totals on paid items)                                                                                                                            |
| History                | State stays consistent with prior actions (removing an item restores the prior subtotal)                                                                                                                          |
| Image                  | Consistent with the organization's brand, reputation and professionalism - a broken image/placeholder text on a page and a leaked stack trace in an API error response are the same oracle on different surfaces  |
| Comparable products    | Consistent with comparable products or implementations - a UI convention (logo goes home, Enter submits, Escape closes) or an API convention (correct HTTP status codes, idempotent GETs, a standard error shape) |
| Claims                 | The product does what its own labels, banners, messages, or documented contract claims                                                                                                                            |
| User expectations      | Supports reasonable user goals smoothly (clear empty states, actionable validation)                                                                                                                               |
| Product consistency    | Internally consistent: names, identifiers and prices match everywhere they appear                                                                                                                                 |
| Purpose                | Controls fulfil their intended purpose (a sort sorts, a filter filters)                                                                                                                                           |
| Statutes and standards | WCAG 2.1 AA, security, semantic HTML, and any domain-specific legal/standards requirement                                                                                                                         |

## Test techniques

Pick the technique that fits the entity or behavior being checked:

| Technique             | Use when                                                           |
| :-------------------- | :----------------------------------------------------------------- |
| Zero / One / Many     | Counts and collections (empty, single, typical, overflow)          |
| Boundary values       | Ranges and limits (min, max, just outside)                         |
| Equivalence classes   | Inputs that behave alike (valid, invalid, special)                 |
| State transition      | Behavior depends on history (cart 1->0, logged in/out)             |
| Decision table        | Several conditions combine into outcomes (rules, discounts)        |
| Pairwise combinations | Many independent options (filters, settings)                       |
| Flow / story          | A credible end-to-end journey that crosses features                |
| Claims                | The product states a promise (banner, FAQ, docs) and you verify it |
| Stress                | Rapid repetition, large input, slow or failing dependencies        |

## Automation decision

Rate each scenario `1` (low) to `3` (high) on Risk (how much a failure
matters), Frequency (how often it's used/changed), Stability (how settled the
feature is), Determinism (can it run reliably without luck/timing/shared
data), and Cost (effort to build and maintain).

- **Automate** when risk and determinism are both at least 2 and cost doesn't
  outweigh risk and frequency.
- **Charter** when risk is high but determinism is low, or it needs a human's
  judgement.
- **Not covered** when risk is low and cost is high - record the reason.

## Defect severity

`High` blocks a core journey or a legal/accessibility standard for many users.
`Medium` degrades a journey or blocks a smaller group. `Low` is cosmetic or minor.

## Defect status

`Open`, `Triaged`, `Remediated`, `Verified`, `Accepted`. Only a clean re-run
moves a defect from `Remediated` to `Verified`. `Accepted` covers a defect that
will never be remediated by design (a seeded demo defect used to prove
detection works) - see `docs/templates/DEFECT_LEDGER.template.md` for how much
write-up depth that actually needs.

## Defect certainty

`Confirmed` (reproduced on a second, fresh page load with durable evidence) or
`Suspected` (seen once without reproducing on a second load, or needs a human
call).

## Triage classification

`Product defect`, `Known defect` (an expected failure tied to an open `DEF-ID`),
`Test issue`, `Environment or data issue`, `Flaky`, `Unclear`.

## Confidence rubric

Every stage ends by reporting this block before stating it's done
(`docs/INTENT.md` §3, §4):

```
## Confidence
- Status: <Done | Needs review>
- Confidence: <1-10>
- Unknowns: <specific list, or "none">
- Rationale: <one line per factor that applied>
```

**Confidence** is scored against _that stage's own Definition of Done_
(`docs/INTENT.md` §4) - not a feeling:

| Band   | Score  | Requires                                                                                                                                                                                                                                                                                                     |
| :----- | :----- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High   | `8-10` | Every Done-criterion met by direct observation (the live target, real run output, a documented contract) - nothing inferred or assumed. `10` only if a re-run would reproduce the same result; `8-9` allows one defensible judgement call (e.g. a priority rating) that doesn't change the underlying facts. |
| Medium | `5-7`  | Every Done-criterion met, but at least one came from inference rather than direct observation, or one open question exists that a human should see - without blocking the write-up.                                                                                                                          |
| Low    | `2-4`  | At least one Done-criterion was skipped, assumed, or couldn't be checked.                                                                                                                                                                                                                                    |
| Failed | `1`    | The stage's own Stop-and-ask condition actually fired - the stage did not complete.                                                                                                                                                                                                                          |

**Unknowns**: name the specific missing fact - "whether `DEF-002` also affects
the cart page, not checked," never "some uncertainty remains."

**Rationale**: one line per factor that actually applied, each citing which
Done-criterion, which observation, or which assumption drove it - not a
general impression ("looks solid").

**The gate**: `Confidence >= 8` **and** `Unknowns: none` is the only
combination that counts as "Done" without flagging for review. Anything else
is, functionally, that stage's existing Stop-and-ask condition - surfaced
through this rubric instead of left to prose that's easy to skim past.

## External systems

The framework is tool-neutral. A team's own tool (Jira, TestRail, a GitHub
issue) may own feature context, test case storage, or defect tracking; without
one, the target's own spec file and defect ledger are the record. Writing to a
shared external tool needs approval each time.
