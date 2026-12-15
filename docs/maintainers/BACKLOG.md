# Backlog and future enhancements

Updated: 2026-12-15.

**Rule: build nothing on this list until a tester or user asks for it.** Nothing here is promised.

Every item had to pass one test: does it help an agent reach correct, trusted tests with less steering, or make the repo easier for a stranger to adopt? What failed the test is under "Dropped", so it is not suggested again. What is shipped and what is in progress is on the status page, `docs/maintainers/PLAN-LEDGER.md`, not here.

## Next

- **Outside-tester trial (first):** 2-3 testers who have not seen the repo, one prompt, on Claude Code, Codex and one other agent. Proves the "any agent" claim and the first-run experience.
- A run on Windows (the `docs.eval` junction fix is unverified there) and a long explorer run on a real app, to see whether the depth rules and the defect re-check hold.
- A fresh trial on a new app with a one or two line prompt. Anything the agent gets wrong with that prompt is a gap to fix in the instructions, not in the prompt.
- Trials by testers who have not seen the repo, at least one on an agent other than Claude Code.

## Gaps left after the first trial fixes

| Gap                        | What it means                                                                                                                  |
| :------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| No stated limit on retries | When `npm run check` fails, nothing says how many times the agent may try before it stops and reports                          |
| Known-defect tests         | A different wrong result at the final check still looks like the known defect; fixing this needs a `CORE_PRINCIPLES.md` change |
| Audit and signed-in pages  | The audit uses no saved session; whether it should is an owner decision                                                        |
| Antigravity explorer       | The explorer's tool names are not proven there; needs a real run                                                               |

## Open items from the 2026-12-15 review

- Trials of the newest wording (sign-off line, "what each step produces", the shortened closing block, the `--workers=1` re-run step) on more than Claude Code.
- The confidence gate (`Confidence >= 8`, `Unknowns: none`) is self-reported, not mechanically checked.
- Docker visual baselines (`npm run test:visual:docker`) not run; Firefox cannot launch on the maintainer's Mac (passes in CI).

## Small additions

- A "which instructions when" table in `docs/USING.md`.
- A README line about "Use this template" (or clone).
- `--only-changed` and `--last-failed` in `docs/USING.md`, after checking them on the installed Playwright version.
- The flow diagram: show review asking for changes, and publish an animated version.

## Larger ideas, in priority order

| #   | Item                                                                    | Why                                                            | Size            | Build when                  |
| :-- | :---------------------------------------------------------------------- | :------------------------------------------------------------- | :-------------- | :-------------------------- |
| 1   | Run the journey on Codex and one more agent                             | Proves the "any coding agent" claim                            | A trial         | Now, with the trials        |
| 2   | `heal` takes a CI artifact, and `heal:verify` reads the Playwright JSON | A CI failure can end in a verdict that is trusted              | Medium          | A team uses CI for real     |
| 3   | A "continue testing this app" skill                                     | The agent resumes from the plan, defect ledger and last report | Small to medium | Testers lose their place    |
| 4   | CI for the user's own target, with the list of secrets to add           | A team cannot run its own tests in CI today                    | Medium          | An adopter asks             |
| 5   | Report-only audit of an existing test suite                             | First step for bringing your own tests                         | Medium          | Testers arrive with a suite |
| 6   | Upgrade path for adopters                                               | Keeps their tests when the framework improves                  | Large           | Real adopters exist         |

### Notes on item 3

It is a skill, not a program. It reads the plan, defect ledger and latest report, picks the highest-priority uncovered scenario, runs that stage, stops wherever a yes is needed, and reports what advanced. It ships only if scripted runs show the right stage runs, nothing is edited before a yes, no stage is skipped, and everyday requests still reach the `change` skill. Unattended or parallel runs are not part of it.

## Small known gaps

Fix one when it bites a tester or a run.

- Setup with no Chrome installed is not yet shown.
- Refusing a pre-filled `.env` and stopping at SSO are not yet proven.
- The Docker run of the `visual-tests` service is still open.
- The baseline smoke check ignores console errors.
- Third-party ads can change accessibility results on some apps.
- The secret-safety guardrail now also catches a hand-written `process.env` read of a secret-looking name (PASS, SECRET, TOKEN, KEY, CRED) or an indexed `process.env[...]` read in a spec; a secret held under a name without those words is still not caught.
- Windows: only `npm run check` is set up to run there (the `check-windows` CI job); it has not run yet, and the agent journey and the browser suites are untested on Windows.
- The old remote branch `adding-additional-features` can be deleted.

## Dropped, with the reason

Revisit only if the reason stops being true.

| Idea                                                | Why it is dropped                                                                                  |
| :-------------------------------------------------- | :------------------------------------------------------------------------------------------------- |
| Pin a model name in every skill and agent           | Changes behaviour, ties the repo to one vendor and goes stale                                      |
| A runtime harness that runs agents unattended       | Needs API keys, cost control and permission to open pull requests; goes against "any coding agent" |
| Test selection from the app's code diff             | The app's code is not in this repo                                                                 |
| Our own context cache or knowledge graph            | Agents already read selectively; a stale index is worse than rereading                             |
| Caching test results                                | A cached pass says nothing about a live app that changed                                           |
| A status summary script                             | "Where was I?" already covers it                                                                   |
| A packaged `npm create` scaffolder                  | Large build; the template button covers the first impression                                       |
| Installing third-party skill packs inside the repo  | They compete with the repo's own routing and edit its entry files                                  |
| Native Cursor, Copilot and Gemini instruction files | Wait until someone uses them                                                                       |
