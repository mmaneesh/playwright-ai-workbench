---
name: test-spec
description: Stage 4 (Test automation). Writes the page objects/fixtures and Playwright specs from a target's test cases, following CORE_PRINCIPLES.md. Covers what used to be separate Automation Design and Evidence phases.
---

# /test-spec: Stage 4

Follow the standalone entry rule (`AGENTS.md`, "Everyday requests") if no target
or plan file exists yet. On a cold start (e.g. "write a test for X" without prior
exploration), inspect the live page first, state the expected result in plain
words, and wait for a yes before writing the test.

Reads the test cases in `specs/<target>.plan.md` and `CORE_PRINCIPLES.md`
(code standards, guardrails, folder structure, naming - not repeated here).
Writes page objects/fixtures/specs under `tests/`, and fills in each
scenario's `Spec:` line in the plan file.

## What never to do

- No new page object, fixture, or helper without a reuse check first - look at
  what the repo already has (`page-objects/`, `fixtures/`).
- No locator or API contract written from memory - check the live target or
  the documented contract.
- No loosening a test to make it pass - a failing test that exposes a real
  defect is a success. Never relax an assertion, exclude a rule, or skip a
  test to turn it green.
- No new scenarios or structure here - that's Stage 2/3; return to `/scenarios`
  if the test case doesn't match what the target actually does.
- No fabricated or truncated evidence - when reporting a run, quote the real
  command, exit code, counts and durations.
- No editing code while reporting a clean run as evidence - a run is clean or
  it isn't; fix first, then re-run.
- No change to shared config (`config/`, hooks, guardrail scripts) without
  calling it out explicitly - it affects every target, not just this one.

## Before the first run

These two rules own the first run going green; `start` and `change` point here.

- **Every locator is resolved on the live page first.** With the browser tool, on the
  page the test opens, check that each locator in the new test matches exactly one
  element (count it, do not just look). A locator that matches none or several is
  fixed before the test is run, never "fixed by the run".
- **Text assertions tolerate whitespace.** Page text often has leading, trailing or
  repeated spaces and line breaks. Compare normalised text (trim, collapse runs of
  whitespace) or a pattern that allows for it (for example a regular expression with
  `\s*`) and still matches the whole value, never a string copied exactly from a padded
  element.

## Spec rules

- **Pick an item by name.** Find the item's container by its exact name, then the control
  inside it. Never pick by position when the test names a specific item.
- **Counts and values match the exact text**, so `1` cannot match `10` or `11`: the whole
  value (`toHaveText('1')` or an anchored pattern), never a substring. A check about one
  item looks inside that item's container.
- **Expected values.** Values the test controls (quantity, typed input) stay concrete. A
  value fixed by a contract or the target file is asserted as written there. For a value
  the app owns and may change (a list price), and that no contract, target file or the user
  fixes, the test case and the expected result shown for approval state the relationship (for
  example cart total = listed unit price x quantity); the test reads the unit price where
  it is listed and asserts the exact computed result. Escape names used in regular
  expressions.
- **Shared account or cart.** Every test still sets its own starting state and runs alone
  (`CORE_PRINCIPLES.md` section 7, Independence). Tests that change the same account, or a
  cart the app keeps for it, go in one spec file with
  `test.describe.configure({ mode: 'default' })`, not `serial`. That file's feature area
  is the shared thing (for example cart); signed-out tests are a separate area. This stops them running at
  the same time within one browser project (several projects or `--repeat-each` can still
  overlap them, so add `--workers=1` to those runs); it never lets one test depend on
  another. Cleanup opens a page once; it does not reload a page it is already on.
- **Known defect.** Keep `test.fail()` with the `defect` annotation (`CORE_PRINCIPLES.md`
  section 7), but call it inside the test body after setup, navigation and the assertions on
  what must still work, just before the assertion that shows the defect, so an earlier
  failure reports as real.
- **Signed-in and signed-out tests go in separate spec files**, each named after what it
  covers.

## Test data

A test that creates records gives each run its own unique values and removes them in
the fixture (`fixtures/`) when the test ends, pass or fail. If the app does not allow
removal, the test says so plainly (a comment and the plan's Unknowns) and the user is told.

## Procedure

1. Write the page object / fixture / spec per `CORE_PRINCIPLES.md`; page objects follow its
   "Page object pattern". Start from the steps recorded for the area in the plan, not from memory of the page. When a spec passes, set its area's row in the plan's "## Coverage map" to `Tested`, and make sure the area has a "## Depth record" row. A test of a failure case fakes the failure with `page.route` (`route.abort`, or `route.fulfill` with a status).
2. Format and check (`AGENTS.md`, Commands).
3. Run the new spec against the real target. It passes green, or fails exactly
   as expected for a known defect (`test.fail()`, with the `DEF-ID` cited, placed as "Spec rules" says).
4. Self-review against every guardrail above before reporting.

## Done / stop conditions (`docs/INTENT.md` §4, Stage 4)

**Done when**: every test case has a matching spec; `npm run check` passes;
the test runs green or fails exactly as expected; self-reviewed against every
relevant guardrail.

**Stop and ask when**: a test can't be made deterministic because of something
real in the target or environment - report the flake pattern; never mask it
with a retry or a sleep. On a site the user does not own, run with `--workers=1`; if it
refuses or blocks, stop and tell them, with no retrying or way around it. To say whether a timeout is load-related, re-run only the
tests that timed out with `--workers=1` and report both results; change no timeout.

Score confidence against the Done criteria above, using the rubric in
`docs/templates/README.md`, before reporting done. Write the confidence
block as this stage's entry under the spec file's "## Confidence Log" section
(rules and format in `specs/TEMPLATE.md`) - not just in the chat report.
`npm run docs:check` verifies the entry is well-formed.

Last step: format and check (`AGENTS.md`, Commands). When this stage is the whole
request, end as `AGENTS.md`, "How every step ends", says.
