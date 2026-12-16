# Project status

Updated: 2026-12-15. What is shipped and what is being worked on. What to do next, known gaps, ideas and what was dropped are in `docs/maintainers/BACKLOG.md` (the one owner of those lists). Intent is in `docs/INTENT.md`; decisions in `docs/LOG.md`. The v2 layer checklists and the Phase 5 any-agent results are in `docs/maintainers/ARCHIVE.md`; other older evidence is in git history.

## Shipped

- Five-stage pipeline (intake, explore, scenarios, test cases, automation) plus PR review, run by the skills in `.agents/skills/` and the `explorer` and `verifier` agents.
- First-time journey, `change` and `heal` skills, and the plan's coverage map and depth record, both enforced by `npm run docs:check`.
- Guardrails and `npm run check` as the gate for every agent; evals for guardrails, docs, targets, scenarios, test cases and the explorer.
- Examples under `examples/` (Sauce Demo with UI, visual and audit suites; BillPay with API tests); CI runs them on Ubuntu.
- Agent trials (headless, owner-run): Claude Code, Codex and Antigravity ran intake and the baseline on fresh sites; Claude Code ran the explorer on a public demo shop with the depth checklist.
- Network tools for the explorer (`--caps=storage,network`) and a re-check before a defect is logged.

## In progress

- Fluff cleanup: stale statements and unused code and config.

## Not verified yet

The agent journey and browser suites on Windows, other agents than Claude Code, and Docker (CI does not build it). Details: `docs/maintainers/BACKLOG.md`.
