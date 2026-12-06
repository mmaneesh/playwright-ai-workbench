# TodoMVC demo: Defect Ledger

- **Target Application**: TodoMVC demo (third party)
- **Target URL**: `https://demo.playwright.dev/todomvc/`
- **Environment**: public demo, no environment file
- **Created**: December 4, 2026
- **Status**: Active Ledger
- **Defect tool**: none

Record format, severity, levels, oracle names and statuses are defined in `docs/templates/DEFECT_LEDGER.template.md` and `docs/templates/README.md`.

---

## 1. Rules

Logging rules are in section 1 of `docs/templates/DEFECT_LEDGER.template.md`.

---

## 2. Summary Table

| Defect ID | Title                                                                            | Severity | Level | Oracle                 | Found by           | Status   | Ticket key |
| :-------- | :------------------------------------------------------------------------------- | :------- | :---- | :--------------------- | :----------------- | :------- | :--------- |
| `DEF-004` | axe `color-contrast` (impact serious): 6 elements on the landing page fail 1.4.3 | Medium   | UI    | Statutes and standards | Baseline, v2 Ph. 3 | Accepted | none       |

Third-party app: it will not be fixed from this repository. Owner approved 2026-12-04.

The elements are listed in `knownDefects` in `examples/todomvc/todomvc.target.ts`. Observed 2026-12-04: CI on Linux (run 47426578613) reports all 6 as violations; macOS reports 4 as violations and 2 (`p:nth-child(3)`, `a[href$="todomvc.com"]`) as incomplete.
