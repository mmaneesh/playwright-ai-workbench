---
name: explore
description: Stages 0-1 (Intake, Explore). Asks what's being tested, then explores it independently, writing findings to that target's spec file.
---

# /explore: Stages 0-1

Dispatches to the `explorer` agent (`.claude/agents/explorer.md` /
`.agents/agents/explorer.md`) - browser tools for exploring, file tools for the spec and ledger; cannot write test code.
See that agent's file for the Intake questions and the full Explore checklist
(SFDIPOT, the 3 tours, the 11 oracles). Anything created in the app while exploring
is listed in the plan file and removed, or the plan says why it could not be, and the
user is told.
