---
name: heal
description: Diagnoses a previously green UI or API test that now fails and ends with one verdict - FIX (the test is wrong), ASK (cannot tell) or FLAG (the app is wrong). Never weakens a test.
---

# /heal: a failing test

Follow the standalone entry rule (`AGENTS.md`, "Everyday requests") if no target
or plan file exists yet. Per `docs/INTENT.md` §10. The guardrails in `CORE_PRINCIPLES.md` apply in full.

## Scope and inputs

- In scope: failures from the UI and API suites. Baseline failures are out of scope.
- Read the failing test and what it uses, `specs/<target>.target.ts`, the documented
  contract if there is one, and `docs/targets/<target>-defects.md`.
- `specs/<target>.plan.md` is not a contract: it never justifies a changed expected value.
- Run the installed `node_modules/.bin/playwright`; never a command that downloads a package.

## Commands

`<config>` is the failing suite's file in `config/`; give one `--project=` for each project
named below.

- Reproduce:
  `node_modules/.bin/playwright test --config=<config> --project=<project> <spec> --retries=0`
- Verify the failing test:
  `node_modules/.bin/playwright test --config=<config> --project=<project> <spec> -g "<title>" --repeat-each=3 --retries=0`
- Rerun the other tests:
  `node_modules/.bin/playwright test --config=<config> --project=<project> --grep-invert "<title>" --retries=0`

A spec under "Shared account or cart" (`test-spec`, "Spec rules") takes `--workers=1`
on these commands.

Which projects:

- Reproduce and verify: each project the failing test runs in.
- Other tests, when the edit touches a shared file (a page object, fixture or helper, or
  anything else more than one spec uses): every project of that config that can launch,
  `*-authenticated` included.
- Other tests, when the edit touches one spec only: the failing test's projects.

Always report by name a browser that cannot launch, on the verdict's `Browsers:` line
only. That alone does not make the verdict ASK: leave its projects out of the commands.

## Diagnose

1. Reproduce the failure with the command above.
2. Save the output, without colour codes, to a file under `playwright-report/heal/`.
3. Observe the app or API itself before deciding. Is the cause the test, the app, or unknown?

## FIX: only when the cause is in the test

- Causes that qualify: a locator, a wait for a real condition, test data.
- Evidence is required: a quote and its source (failure output, target file, or
  documented contract).
- An expected value, or any `expect(` line, changes only with evidence from a contract,
  the target file or a defect entry.
- Make the smallest edit. Run both verification commands above; known-defect tests are
  among the other tests.
- If either run fails, undo the edit; the verdict is ASK.

## ASK: cannot tell whether the test or the app is wrong

- Stop. Edit nothing. State exactly what you need, from whom.
- A case that cannot be checked is ASK, with "not checked".

## FLAG: the app is wrong

- Report the defect with evidence in the target's defect ledger; durable evidence goes
  under `docs/targets/evidence/`.
- Leave the test strict and failing.

## Never

- The bans in `CORE_PRINCIPLES.md` section 3.

## Verdict (fixed format)

Write it to `playwright-report/heal/<name>.verdict.md`, one quote per line:

Quotes must appear exactly as printed in the source: do not backslash-escape or reformat them.

```
## Heal verdict
Test: <spec path> › <title>
Decision: FIX | ASK | FLAG
Evidence:
- "<verbatim quote>" (source: <file path>)
Change: <file: what changed> | none
Verification: <command> -> <counts>; others: <command> -> <counts> | not checked
Browsers: <name> could not launch, so it was not run | all launched
Needs: <what exactly, ASK only>
```

Then run `npm run heal:verify <verdict file>` and paste its output in your report. It
downgrades an unverified FIX or FLAG to ASK; that verdict is the one you report. Quotes
are at least 8 characters, in one `Evidence:` block. It checks that quotes exist, not
that they support the decision.

## Done / stop conditions (`docs/INTENT.md` §3)

**Done when**: one verdict per failing test, verified by `heal:verify`.

**Stop and ask when**: the failure cannot be reproduced or the target cannot be
reached - the verdict is ASK, saying what is missing.
