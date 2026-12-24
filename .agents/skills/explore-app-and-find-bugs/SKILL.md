---
name: explore-app-and-find-bugs
description: Explore the app and find bugs (Stages 0-1: Intake, Explore; triggers on "explore" and "find bugs on this page/flow"). Explores a live app or specific flow independently, logs Confirmed and Suspected bugs with evidence, and writes findings to the spec file and defect ledger without writing test code.
---

# /explore-app-and-find-bugs: explore & find bugs

Follow the standalone entry rule (`AGENTS.md`, "Everyday requests") if no target
or plan file exists yet: it works from just a URL and permission to test, and
also triggers on "find bugs on this page" / "find bugs on this flow".

Dispatches to the `explorer` agent (`.claude/agents/explorer.md` /
`.agents/agents/explorer.md`) - browser tools for exploring, file tools for the spec and ledger; never writes test code (a repro test is written only on request through `change`).
See that agent's file for the Intake questions and the full Explore checklist
(SFDIPOT, the 3 tours, the 11 oracles). When scoped to a specific page or flow,
stay within that scope. Anything created in the app while exploring
is listed in the plan file and removed, or the plan says why it could not be, and the
user is told.

If the explorer subagent cannot start, run the same checklist yourself, say so, and
still write no test code.

When triggered as a bug hunt ("find bugs on this page / flow"), end with a short
chat report listing `Confirmed` and `Suspected` defects with links to their
entries in `docs/targets/<target>-defects.md`, and list the files created
(target file, stub plan, defect ledger, evidence screenshots).

The Confidence Log entry follows `specs/TEMPLATE.md`. Last step (the explorer cannot
run commands): format and check (`AGENTS.md`, Commands). Then end as `AGENTS.md`,
"How every step ends", says.
