# Database testing without direct access

Moved from `CORE_PRINCIPLES.md` section 8.

Applies only when Stage 0 Intake confirms a target has data-mutating
operations (create/update/delete, via UI or API) but no direct database
access. The moment a target _does_ expose real DB access, this section is
superseded for that target - write actual `tests/db/` specs against it
instead (`docs/INTENT.md` §8); this is not the permanent approach, it's what
stands in for one.

**Core principle**: verify data integrity through observable behavior, not
storage internals. If a mutation can't be checked at the DB layer, prove it
persisted or behaved correctly through a _different_ surface than the one
that made the change - using this project's existing 11 oracles
(`docs/templates/README.md`), not new vocabulary.

| Technique                                      | Oracle              | What it catches                                                                                                                                                    | Example in this repo                                                                                                                                                            |
| :--------------------------------------------- | :------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Round-trip persistence**                     | History             | A write that appears to succeed but didn't actually persist. Write via one surface, re-read via another or a fresh session - never trust the write response alone. | n/a yet - no current target needs it; would look like creating a biller via the API then confirming it via a second, independent `GET`.                                         |
| **Isolation under concurrency**                | Product consistency | Two concurrent operations corrupting shared state.                                                                                                                 | `examples/billpay/tests/api/billing-lifecycle.spec.ts`'s `isolatedUser` fixture - a unique user + payment method per run, stress-tested with two concurrent runs, no collision. |
| **Referential integrity, observed indirectly** | History             | Deleting/removing a parent resource leaving orphaned or wrongly-cascaded dependents.                                                                               | n/a yet - would look like deleting a biller via the API, then checking its bills via a `GET`, not a DB foreign-key check.                                                       |
| **Idempotency / duplicate prevention**         | Purpose             | Repeating the same mutation (a retried request, a double-click) double-applying it.                                                                                | n/a yet.                                                                                                                                                                        |

**Explicit non-goals**: no direct SQL assertions, no schema validation, no
transaction-level testing. Those require real DB access and this section
does not fake them.
