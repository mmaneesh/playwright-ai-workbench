---
name: pr-review
description: Stage 5 (PR review). Invokes the verifier agent to review a diff against CORE_PRINCIPLES.md and the target's spec file, and report a recommended verdict.
---

# /pr-review: Stage 5

Follow the standalone entry rule (`AGENTS.md`, "Everyday requests") if no target
or plan file exists yet.

Dispatches to the `verifier` agent (`.claude/agents/verifier.md` /
`.agents/agents/verifier.md`) - no edit tools, does not fix code, cannot give
the final merge decision. See that agent's file for its full procedure and
review-area table.

The human always makes the final merge decision (`docs/INTENT.md` §4, Stage 5).

End as `AGENTS.md`, "How every step ends", says.
