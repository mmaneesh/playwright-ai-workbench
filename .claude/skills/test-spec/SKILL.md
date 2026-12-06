---
name: test-spec
description: Stage 4 (Test automation). Writes the page objects/fixtures and Playwright specs from a target's test cases, following CORE_PRINCIPLES.md. Covers what used to be separate Automation Design and Evidence phases.
---

# /test-spec: Stage 4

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
  `\s*`), never a string copied exactly from a padded element.

## Test data

A test that creates records gives each run its own unique values and removes them in
the fixture (`fixtures/`) when the test ends, pass or fail. If the app does not allow
removal, the test says so plainly (a comment and the plan's Unknowns) and the user is told.

## Procedure

1. Write the page object / fixture / spec per `CORE_PRINCIPLES.md`.
2. Run `npm run check`.
3. Run the new spec against the real target. It passes green, or fails exactly
   as expected for a known defect (`test.fail()`, with the `DEF-ID` cited).
4. Self-review against every guardrail above before reporting.

## Done / stop conditions (`docs/INTENT.md` §4, Stage 4)

**Done when**: every test case has a matching spec; `npm run check` passes;
the test runs green or fails exactly as expected; self-reviewed against every
relevant guardrail.

**Stop and ask when**: a test can't be made deterministic because of something
real in the target or environment - report the flake pattern; never mask it
with a retry or a sleep.

Score confidence against the Done criteria above, using the rubric in
`docs/templates/README.md`, before reporting done. Append the confidence
block as a dated entry under the spec file's "## Confidence Log" section
(format in `specs/TEMPLATE.md`) - not just in the chat report.
`npm run docs:check` verifies the entry is well-formed.
