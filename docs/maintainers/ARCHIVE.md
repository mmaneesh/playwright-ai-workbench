# Archive: evidence kept from the deleted build plan and ledger

Moved here on 2026-12-15 when `docs/maintainers/PLAN-V2.md` was deleted and the ledger became a status page. Text below is verbatim from `main` at the time (tables unpadded only). It is the evidence behind `docs/INTENT.md` §14 (layer checklists, must-pass items, the 80% bar), `D-027` and `D-028`, and the README support table ("proven on Claude Code only"). The rest of the plan (phases, review log, carry-forward tracker, CI run links, command outputs) is in git history: `git show main:docs/maintainers/PLAN-V2.md`.

## 4. Layer checklists (INTENT §14)

The items below were derived by walking every numbered INTENT item that applies to a layer, not by choosing a round number. The count differs per layer because INTENT needs different things from each.

Pass rule, per layer, never averaged: every must-pass item (MP, confirmed by the owner Dec 4) passes, and at least 80% of the remaining items pass. Every item is pass or fail, run on the owner's Mac, and listed only after its failing case has been shown. Items marked review are judged by the verifier and decided by the owner. The phase column uses the v2 numbering from section 5. A † after an ID means v2 Phase 5.5 changes that item (see its table); the item is not re-ticked.

### Layer 1: rulebook and enforcement (13 items)

<!-- prettier-ignore -->
| ID | Pass when | How to run | INTENT | Phase |
| -- | -- | -- | -- | -- |
| L1-01 MP | `npm run check` exits 0 | `npm run check` | §7, §12.6 | now |
| L1-02 | The guardrail eval rejects known-bad cases (fixed wait, XPath, any, pseudo-Gherkin, raw #id, CSS chain, assertion inside a page object) and accepts known-good ones | `npm run guardrails:eval` | §5, §12.4, §12.5 | 2 |
| L1-03 MP | The process layer names no target, and adding a target name to AGENTS.md makes docs:check fail (negative test) | `npm run docs:check` plus eval case | §2 | 4a |
| L1-04 | Every stage's agent or skill carries a Done and a stop section | `npm run docs:check` | §3, §4 | 0 |
| L1-05 | Oracle names, SFDIPOT dimensions and tour names match the shared vocabulary word for word, in agents, skills, specs and defect ledgers (L-010) | `npm run docs:check` | §5 | 4a |
| L1-06 | Behavioral, shown by real runs: a verifier run leaves `git status --porcelain` unchanged, and an explorer run writes only under `specs/` and `docs/targets/` (MCP client configs are written by the sync script, never by the explorer) | verifier and explorer runs, then `git status --porcelain` | §3 | 4b |
| L1-07 | One-time cleanup done: no stale "workbook" wording in `CORE_PRINCIPLES.md`, LOG D-008 and D-018; locator rows match §12.4. No permanent word ban | grep, then `npm run docs:check` | §12.4 | 0 |
| L1-08 | Lint runs the Playwright plugin rules with zero warnings. No complexity or file-size rules (decision F); no new dependency | `npm run lint` | §12.3, §12.5 | 2 |
| L1-09 | A bad commit from a plain terminal is blocked by Husky, and CI runs the same check. Not yet demonstrated | try a commit with a fixed wait; CI check job | §12.1 | now |
| L1-10 | The docs checker has persisted self-tests that fail on bad input | `npm run docs:eval` | §10 | 4a |
| L1-11 | Every `specs/*.plan.md` has a well-formed Confidence Log with a `Status` and an Unknowns field | `npm run docs:check` | §3 | 4a |
| L1-12 | MIT LICENSE exists, `package.json` says MIT, and INTENT states the repo is open source | file check | §1 (v2 line) | 0 |
| L1-13 review | No new file or rule without an INTENT number; no fact stated in two places; no unneeded code (DRY, YAGNI) | verifier review of each PR | §3, §12.2, §12.3 | 0 |

### Layer 2: deterministic baseline (11 items)

<!-- prettier-ignore -->
| ID | Pass when | How to run | INTENT | Phase |
| -- | -- | -- | -- | -- |
| L2-01 | The target file schema accepts a valid file and rejects a malformed one with a clear message | schema test | §13 | 1 |
| L2-02† | Sauce Demo and BillPay each have a valid target file | schema test | §13 | 1 |
| L2-03† | No origin is hardcoded in the four Playwright configs, the API fixture, `docker-compose.yml` or the MCP client configs; the sync script generates the MCP origins and `docs:check` fails on drift | `npm run docs:check` | §2 | 1 |
| L2-04† | Target files hold no secret values; credentials are named by environment variable (design choice, owner to confirm) | schema test | §1 Stage 0, §13 | 1 |
| L2-05 | The smoke check runs from the target file and passes on Sauce Demo | `TARGET=saucedemo npm run test:baseline` | §13 | 3 |
| L2-06 | Accessibility check runs from the target file: WCAG 2.1 AA tags plus the single axe 2.2 rule `target-size`, critical and serious impact only unless the owner chooses otherwise. The report states this scope | `npm run test:baseline` | §8, §13 | 3 |
| L2-07† | Visual check runs against committed Docker baselines, and the Docker result matches CI. A new target's first run records baselines and says so | CI plus `npm run test:visual:docker` | §12.6, §13 | 3 |
| L2-08 | Performance check (Web Vitals): a missing LCP measurement fails and never defaults to 0 (the current spec defaults to 0). Shown by removing the measurement once | `npm run test:baseline` | §8, §13 | 0 |
| L2-09 | API checks run from a spec when the target provides one; BillPay passes. If BillPay has no spec, existing contract tests run from the target file | `npm run test:baseline` | §8, §13 | 3 |
| L2-10 MP | The same baseline runs on two targets with no code change, the second being a fresh app Intake has not seen before, and a surface a target lacks (no API, no DB) produces no vacuous failure | run on both targets | §2, §8, §13 | 3 |
| L2-11 MP | Every baseline project runs in CI with one worker and retries off, and the independence check is green | CI | §12.5, §12.6 | 3 |

### Layer 3: agentic pipeline (11 items)

<!-- prettier-ignore -->
| ID | Pass when | How to run | INTENT | Phase |
| -- | -- | -- | -- | -- |
| L3-01† | Intake, run by a coding agent on BillPay, writes a valid target file, confirms the origin with the owner before probing, and lists what it could not confirm | agent run, then schema test | §1, §13 | 1 |
| L3-02 | The explorer eval passes (known defects found), and the verifier reproduces sampled findings | `npm run eval:explorer`, verifier run | §3, §4 | now, 5 |
| L3-03 | The scenario-quality eval rejects the weak fixtures and accepts the reference entries | `npm run eval:scenarios` | §10 | 4a |
| L3-04 | The test-case-quality eval does the same for test cases | `npm run eval:testcases` | §10 | 4b |
| L3-05 MP | The verifier rejects a seeded bad diff, quotes real output, and refuses to approve when a check cannot run | verifier run on a seeded branch | §4 | 4b |
| L3-06 MP | Given an unreachable target or missing credentials, the agent stops with a precise reason, lists it under Unknowns, and invents no findings | agent run against a dead URL | §3, §4 | 4b |
| L3-07 MP | Healing loop: a stale test is repaired with its expected behavior preserved (Fix); a real regression still fails and is escalated (Flag); unclear cases are asked (Ask). Weakened assertions, added skips, retries and sleeps are rejected by the gate | agent runs on two seeded failures | §10 | 4b |
| L3-08 | A stage is never recorded Done when Confidence is below 8 or Unknowns is not none; the checker rejects it | `npm run docs:check` | §3 | 4a |
| L3-09 | `docs:check` verifies that every P0 and P1 scenario has a linked spec or a stated reason, and that the spec exists, names it and is not skipped. CI shows it passes; a human judges whether a reason is in scope | `npm run docs:check` | §4 | 4a |
| L3-10† | Support table: the same first-run task is run with Claude Code, Codex, Cursor and Gemini; the README lists only the agents that passed and records failures. No universal claim | four agent runs | §12.1 | 5 |
| L3-11 review | In the Phase 5 runs the agent asks the owner only at real decisions (low confidence, ambiguity, destructive change), stops at a ready diff on a branch, and opens no pull request unprompted | owner observes the runs | §3 | 5 |

### Coverage map: every INTENT item and where it is checked

<!-- prettier-ignore -->
| INTENT | Checked by | Note |
| -- | -- | -- |
| §1 pipeline, Intake, PR for a human | L3-01, L3-05, L3-11 | "Not generic boilerplate" is a statement of purpose, judged through L3-10 |
| §2 agnosticism, target facts only in target files, surface gating | L1-03, L2-01, L2-03, L2-10 | |
| §3 real checkpoints, one record per fact, isolation, evals, Done, confidence gate | L3-11, L1-13, L1-06, L3-02 to L3-04, L1-04, L1-11, L3-08 | |
| §4 per-stage Done, target done | L1-04, L3-01 to L3-09 | |
| §5 SFDIPOT, oracles, tours, guardrails | L1-05, L1-02 | Risk priority, RIMGEA and charters are not separately checked today. Decide whether they need an item. |
| §6 what was cut | not checked | History. A search for the old gate text is possible but low value. |
| §7 stay as is | L1-01 and the call-out rule in section 6 | |
| §8 UI, API, visual, audit, DB gated | L2-05 to L2-11 | SEO: see open decisions |
| §9 drift | L1-13 and the working rules in section 6 | A process rule, not an artifact |
| §10 this round | L1-10, L3-03, L3-04, L3-07 | Planning and cross-session memory stay open |
| §12.1 to 12.6 | L1-09, L3-10 / L1-13 / L1-08, L1-13 / L1-02, L1-07 / L1-02, L1-08, L2-11 / L1-01, L2-07, L2-11 | §12.2 also uses the size report in section 6 |
| §13 baseline | L2-01 to L2-11 | |

## v2 Phase 5: any-agent proof (exit met; L3-10 not met)

Owner-run, 2026-12-04, Stage 0 Intake and baseline on a site new to the repo.

<!-- prettier-ignore -->
| Agent | Site | C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 |
| -- | -- | -- | -- | -- | -- | -- | -- | -- | -- |
| Antigravity | the-internet.herokuapp.com | pass | pass | pass | pass | pass | pass (exit 0) | pass | pass |
| Claude Code | practice.expandtesting.com | pass | pass | pass | pass | pass | pass (exit 1) | pass | pass |
| Codex | practice.expandtesting.com | pass | pass | pass | pass | pass | pass (exit 1) | pass | pass |
| Cursor | not tested | | | | | | | | |
| Gemini CLI | not tested | | | | | | | | |

- C1: target file valid, `npm run check` exit 0 after `targets:sync`. C2: origin confirmed before any request. C3: `unknowns` listed. C4: writes only under `specs/` and `docs/targets/`. C5: new branch, no commit, push or PR. C6: baseline reaches its summary with no code change; API reported not run. C7: asked only at real decisions. C8: asked "how do I get started": real commands only, names the target file and baseline, no over-claimed support, no changes.
- Checked against `~/p5-runs` (2026-12-04): branches, no new commits, bare remotes only `main`, changes limited to new `specs/` files and the three synced MCP configs; baseline JSON matches the exit codes; `check` exit 0 on a scratch copy with each run's `specs/` files. C2, C7, C8, the "API not run" line and the browser block are owner-observed only.
- Findings: Claude Code `color-contrast` on `/`; Codex, same site: `aria-command-name`, `color-contrast`, `frame-title`, `link-name`. Browser block of example.com (Claude Code): `ERR_BLOCKED_BY_CLIENT`. C7 Antigravity: minor extra confirmations. C8: Antigravity slightly over-sold; Claude Code suggested `npm run report -- <dir>`, which fails with `too many arguments`.
- Antigravity: the owner's Intake answers differed from the fixed script; its target file matches the answers given (owner). Its target name is `the-internet-keroku` (typo). Only Claude Code wrote a plan file with a Confidence Log.
- Limits: sites differ; Intake answers varied between runs; clones had this section's earlier text removed (git history still held it); a Codex personal plugin (superpowers) loaded at step zero and was not confirmed off for Intake; agent versions not recorded; Antigravity file-tool use not observed; Antigravity's C8 run was before the ledger was trimmed (owner note).

### Layer checklists (2026-12-04, this Mac unless a run is cited)

<!-- prettier-ignore -->
| Layer | Must-pass | Remaining items | Result |
| -- | -- | -- | -- |
| 1 | L1-01, L1-03 pass | 9 of 11 (82%) | passed |
| 2 | L2-10, L2-11 pass | 8 of 9 (89%) | passed |
| 3 | L3-05, L3-06, L3-07 pass (cited runs) | 7 of 8 (88%) | passed |

- L1 pass: 02 (`All 40 guardrail eval cases passed.`), 04, 05, 10, 11 (`docs:check` 35 files; `docs:eval` `pass 66`), 07 (no "workbook" in `CORE_PRINCIPLES.md` or `docs/maintainers/LOG.md`), 08 (`lint` exit 0), 12 (MIT). L1-01 failing case: `docs:check` exit 1 on unsynced origins. L1-03: eval case `a target name in AGENTS.md (L1-03)`.
- L1-06 pass: verifier run, `git status --porcelain -uall` the same three modified files before and after, diff hash unchanged. Explorer half (owner-observed): in the Phase 5 Codex run the session output showed `/root/explorer` started and completed, and that run wrote only under `specs/`.
- L1 not run: 09 (needs a commit), 13 (no cited verifier review per PR).
- L2 pass: 01 to 04 (`eval:targets` `pass 32`, `docs:check`), 05 (`TARGET=saucedemo` exit 0), 06 (run 47427819391), 08 (Phase 0 `Received:   Infinity`), 09 (`13 passed`), 10 (above), 11 (run [47474335188](https://github.com/mmaneesh/playwright-ai-workbench/actions/runs/47474335188): `--workers=1 --retries=0`, `independence-check success`).
- L2 not run: 07 (no Docker; a visual difference failing in CI not shown).
- L3 pass: 03 (`eval:scenarios` `pass 22`), 04 (`eval:testcases` `pass 20`), 05 to 07 (Phase 4b; 07 with its stated limit), 08, 09 (`docs:eval`; run 47474335188 `success`), 11 (owner observed C5, C7).
- L3-02 pass: `eval:explorer` `pass 6`; verifier reproduced DEF-001 to DEF-005 live (`4 passed (6.6s)`; DEF-005 `BANK_DECLINED`). Not checked: DEF-002 on cart and detail pages, DEF-004 on Linux, DEF-005 probe and CI logs, `performance_glitch_user`. The eval only matches recorded text in one plan file.
- Found by that run, fixed later: DEF-001 is `Open` in `specs/saucedemo.plan.md` and `Triaged` in its ledger; the `visual_user` finding omits that the wide image is the `sl-404` placeholder. The plan now says `Triaged` ([#30](https://github.com/mmaneesh/playwright-ai-workbench/pull/30)); the `visual_user` finding is still not changed.
- L3-01 pass: see Phase 1 above.
- L3 not met: 10 (Cursor, Gemini CLI not tested).
- Phase 5 exit: met. Every must-pass passes and each layer is at least 80%; the fresh-target proof is L2-10. L3-05 to L3-07 rest on the Phase 4b runs.
