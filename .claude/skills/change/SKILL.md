---
name: change
description: Everyday requests after the first run. Use it BEFORE touching any file when the user says things like: add a test; the button was renamed, now says, was changed on purpose, the label changed and it is intended, update the test; remove or delete a test; run my tests; the test is failing; what did I do last time; where was I. Shows what will change in plain words and waits for a yes before a test is written, what it checks is changed, or a test is removed. Runs every command itself and opens the report.
---

# /change: add, change or delete a test

Follow the standalone entry rule (`AGENTS.md`, "Everyday requests") if no target
or plan file exists yet. `docs/INTENT.md` §1 owns the rules (changing tests, test data, returning, results);
this file only sequences them. The user types no terminal commands: run every command
yourself.
Plain words only: no internal terms (skill, agent, stage names, fixture, locator).
Start from the target file `specs/<target>.target.ts` and the tests in `tests/` for it.
A new test is not written before the user's yes; changing or deleting one follows
`AGENTS.md`, "Everyday requests".
Which app is meant? If more than one target file exists and the user did not say, ask.

## Add a test

1. Ask in plain words what should be checked, if it is not clear.
2. Look at the live app for that part (the explorer's rules: never guess a locator).
3. Show the expected result in one or two plain sentences, taken from the live app
   (check any "does or does not happen" claim as step 6 of the `start` skill says).
   Say first anything that cannot be asserted. Wait for a yes. Write nothing before it;
   apply requested changes and ask again.
4. Write it with the `test-spec` skill (`CORE_PRINCIPLES.md` owns the rules), in the
   folder the target's other tests use.
   Before running it, follow "Before the first run" in that skill (every locator
   resolved on the live page; text assertions tolerate whitespace).
5. Run it (see "Run and report"). Quote the real result.

## Change a test

- **The app changed on purpose** (the user says so): show the old expectation and the
  new one side by side, in plain words, from the test and the live app. Change the test
  only after a yes. Without the user saying it was on purpose, do not treat a failure
  as a change: use "A test fails" below.
- **The test itself is wrong** (a wrong step, not a wrong expectation): say what is
  wrong and what you will change, then change it.

## Delete a test

Say which file and which test, and what it checks. Wait for a yes. Then remove only that
test (and the file if it is now empty), and run the rest.

## Where was I

When the user returns, say before anything else, in plain words:

- what exists: the app, and the tests per area, and what the tests expect (from the test
  files);
- what last ran, and when (from `playwright-report/`, by modification time);
- what passed and what failed, then close as `AGENTS.md`, "How every step ends", says.

Read the report files; do not ask the user to run anything. If nothing has run yet, say
so. Describe the app's current state only if you checked it live in this session;
otherwise say the app was not checked live.

## Test data

- Ask what may be created in the app. Never use records that other tests or other
  people use.
- Creating and removing records follows "Test data" in the `test-spec` skill.
- Never put a password, key or token in a test, a fixture or a report: names of
  environment variables only.

## A test fails (the heal rule)

Follow the `heal` skill. In short:

- A fix needs evidence: say what changed on the page (what it was, what it is now,
  where you saw it). A fix with no such evidence is not made: ask the user.
- Never loosen a check to make a test pass. If the app looks wrong, say so as a defect.

## Run and report

1. Format and check (`AGENTS.md`, Commands).
2. Run only the affected tests, Chromium only, with `TARGET` set in the environment:
   `npx playwright test --config=config/playwright.<ui|api>.config.ts --project=chromium <path>`
   (the API config has no project flag). Quote the real result.
3. Check results by reading the output and the report files yourself. A failing test is
   reported in plain words, never loosened.
4. Open the report as step 9 of the `start` skill says; for another suite name its
   folder (`npm run report -- playwright-report/api`, or `.../audit`).

**Screenshots of the pages:** use `npm run test:baseline` (`docs/USING.md`, "Audit
and visual checks"). Write your own visual test only for a state it does not cover,
and keep `baseline` out of its snapshot names.

**An audit:** `npm run test:audit` with `TARGET` set. A red audit is not "A test
fails" above: follow `docs/USING.md`, "Audit and visual checks" (what it covers,
recording findings, rerunning).

After adding, changing, deleting or running: end as `AGENTS.md`, "How every step
ends", says.

## Done / stop conditions

**Done when**: the user said yes where a yes is required (add, an intentional change,
delete), the affected tests ran against the real app with the result quoted, and the
report is open.
**Stop and ask when**: there is no evidence for a fix; the app cannot be reached; an
expected result cannot be taken from the live app; or the request would change records
other people use. Report the specific blocker; never invent an outcome.
