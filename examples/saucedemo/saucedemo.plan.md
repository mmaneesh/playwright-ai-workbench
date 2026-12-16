# Sauce Demo (Swag Labs): Test Plan

Migrated 2026-11-14 from the retired Sauce Demo workbook (its Sections 1-2)
into this single-file format (`docs/INTENT.md` §3, §11). No findings were dropped
in the move - see `examples/saucedemo/saucedemo-defects.md` for the defect ledger.

## Stage 0 - Intake

Recorded in `examples/saucedemo/saucedemo.target.ts`.

## Demo accounts

Six published accounts, password `secret_sauce` for all: `standard_user` (happy
path), `locked_out_user` (clean, accessible lockout error), `problem_user`,
`performance_glitch_user`, `error_user`, `visual_user` (the last four are Sauce
Labs' own seeded-defect accounts).

## Context

- **Core value proposition**: a sandbox for a QA engineer or automation
  framework to practice against - no real shoppers, no real inventory or
  payment.
- **Top risks to value**: see Risk Register below.
- **Testability**: high - clean `data-test` attributes once confirmed (this
  site uses `data-test`, not Playwright's default `data-testid`).

## Risk Register

| Risk ID | Failure mode                                                                               | Likelihood | Impact | Priority |
| :------ | :----------------------------------------------------------------------------------------- | :--------- | :----- | :------- |
| `R-001` | A user cannot log in, or a locked-out user gets no clear explanation                       | M          | H      | `P0`     |
| `R-002` | Adding or removing a product shows the wrong cart count                                    | M          | H      | `P0`     |
| `R-003` | Checkout cannot be completed at all                                                        | L          | H      | `P0`     |
| `R-004` | A keyboard user's checkout is silently cancelled instead of advanced (`DEF-001`)           | H          | M      | `P1`     |
| `R-005` | Sort control does not actually reorder the product list                                    | L          | M      | `P2`     |
| `R-006` | A product renders the wrong (or no) image and nothing notices (`DEF-002`)                  | L          | M      | `P2`     |
| `R-007` | The checkout form throws an uncaught client-side exception and nothing notices (`DEF-003`) | L          | M      | `P2`     |
| `R-008` | A layout or rendering regression on login/inventory/cart/checkout goes unnoticed           | L          | M      | `P2`     |
| `R-009` | A failing image request breaks the product list or adding to the cart                      | L          | M      | `P2`     |

## Coverage map

Built from the scenarios, charters and "Not covered" table below; nothing new was explored.

| Area                         | Status       | Pass | Risks                     | Scenarios                                                  |
| :--------------------------- | :----------- | :--- | :------------------------ | :--------------------------------------------------------- |
| Login and locked-out account | Tested       | In   | `R-001`                   | `SC-001`, `SC-002`, `SC-016`, `SC-017`, `SC-018`           |
| Cart                         | Tested       | In   | `R-002`                   | `SC-003`, `SC-004`                                         |
| Checkout                     | Tested       | In   | `R-003`, `R-004`, `R-007` | `SC-005`, `SC-006`, `SC-010`, `SC-019`, `SC-020`, `SC-021` |
| Sorting                      | Tested       | In   | `R-005`                   | `SC-007`                                                   |
| Product images               | Tested       | In   | `R-006`, `R-009`          | `SC-008`, `SC-022`                                         |
| Page layout (visual)         | Tested       | In   | `R-008`                   | `SC-011`, `SC-012`, `SC-013`, `SC-014`, `SC-015`           |
| Slow account timing          | Explored     | Out  | -                         | -                                                          |
| Landmark roles (`CH-002`)    | Not explored | Out  | -                         | -                                                          |
| visual_user layout           | Explored     | Out  | -                         | -                                                          |
| API and audit                | Not explored | Out  | -                         | -                                                          |

## Depth record

Built from the scenarios below; nothing new was explored.

| Area                         | Positive                                             | Negative                                       | Edge                                                    | Failure                               |
| :--------------------------- | :--------------------------------------------------- | :--------------------------------------------- | :------------------------------------------------------ | :------------------------------------ |
| Login and locked-out account | Tried (SC-001)                                       | Tried (SC-002, SC-017)                         | Tried (SC-016, SC-018); over-long credentials not tried | Not tried: a failing sign-in request  |
| Cart                         | Tried (SC-003)                                       | Not tried: the cart takes no typed input       | Tried (SC-004)                                          | Not tried: a failing cart request     |
| Checkout                     | Tried (SC-005)                                       | Tried (SC-006, SC-010, SC-019, SC-020, SC-021) | Not tried: very long or unusual field values            | Not tried: a failing checkout request |
| Sorting                      | Tried (SC-007)                                       | Not tried: no typed input                      | Not tried: only one sort order checked                  | Not tried: no request is made         |
| Product images               | Not tried: only the broken-image account was checked | Tried (SC-008)                                 | Not tried: small screens                                | Tried (SC-022)                        |
| Page layout (visual)         | Tried (SC-011 to SC-015)                             | Not tried: no input                            | Not tried: baselines cover three sizes only             | Not tried: a failing page request     |

## Scenarios

### SC-001 - Valid login reaches the inventory page

- Risk: `R-001` · Priority: `P0` · Technique: Equivalence classes · Oracle: User expectations
- Preconditions: guest, `standard_user`/`secret_sauce`
- Test case: 1) Log in as `standard_user` -> expect: inventory page loads, title "Products"
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/login.spec.ts`

### SC-002 - Locked-out user sees a clear, accessible error

- Risk: `R-001` · Priority: `P1` · Technique: Equivalence classes · Oracle: Explainability
- Preconditions: guest, `locked_out_user`/`secret_sauce`
- Test case: 1) Log in as `locked_out_user` -> expect: accessible (`role="alert"`) error containing "locked out"; no navigation to inventory
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/login.spec.ts`

### SC-003 - Adding a product updates the badge and the cart page

- Risk: `R-002` · Priority: `P0` · Technique: State transition · Oracle: History
- Preconditions: logged in as `standard_user`, empty cart
- Test case: 1) Add a product -> expect: header badge shows "1" 2) Open cart -> expect: 1 item listed
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/cart.authenticated.spec.ts`

### SC-004 - Removing the only item clears the badge and empties the cart

- Risk: `R-002` · Priority: `P1` · Technique: State transition · Oracle: History
- Preconditions: logged in, one item in cart
- Test case: 1) Remove the item -> expect: cart shows 0 items, badge hidden
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/cart.authenticated.spec.ts`

### SC-005 - A full checkout completes and reaches the confirmation page

- Risk: `R-003` · Priority: `P0` · Technique: Flow / story · Oracle: Claims
- Preconditions: logged in, one item in cart
- Test case: 1) Checkout, fill info, continue -> expect: total equals subtotal + tax 2) Finish -> expect: "Thank you for your order!" confirmation
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/checkout.authenticated.spec.ts`

### SC-006 - Enter on checkout step one does not silently cancel the order

- Risk: `R-004` · Priority: `P1` · Technique: Comparable products (convention) · Oracle: Comparable products
- Preconditions: logged in, on checkout step one with valid field values
- Test case: 1) Fill the form, press Enter instead of clicking Continue -> expect: advances to step two, not back to the cart
- Decision: `Automate (known-defect)` - DEFECT (`DEF-001`, `Triaged`): Cancel precedes Continue in the shared form's DOM order, so Enter's implicit submit hits Cancel instead. Automated as an expected failure (`test.fail()`) until fixed.
- Spec: `examples/saucedemo/tests/ui/checkout.authenticated.spec.ts`

### SC-007 - Sorting by "Price (low to high)" actually reorders the list

- Risk: `R-005` · Priority: `P2` · Technique: Claims · Oracle: Purpose
- Preconditions: logged in, on the inventory page
- Test case: 1) Sort by "Price (low to high)" -> expect: at least one product listed, prices ascending
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/inventory.authenticated.spec.ts`

### SC-008 - problem_user sees the same broken placeholder image for every product

- Risk: `R-006` · Priority: `P2` · Technique: Claims · Oracle: Claims
- Preconditions: guest, `problem_user`/`secret_sauce`
- Test case: 1) Log in, view inventory -> expect: at least one product listed, all images identical (the seeded `sl-404-*.jpg` placeholder)
- Decision: `Automate (known-defect)` - DEFECT (`DEF-002`, `Accepted` - seeded, won't be remediated): verified via DOM `src` + a live network trace (only 1 unique image request for 6 products).
- Spec: `examples/saucedemo/tests/ui/seeded-accounts.spec.ts`

### SC-010 - error_user throws an uncaught exception filling the checkout form

- Risk: `R-007` · Priority: `P2` · Technique: Fault injection (seeded account) · Oracle: Explainability
- Preconditions: guest, `error_user`/`secret_sauce`, one item in cart
- Test case: 1) Reach checkout step one, fill the form -> expect: a `pageerror` event fires (the seeded `TypeError` in the app's own `onChange` handler)
- Decision: `Automate (known-defect)` - DEFECT (`DEF-003`, `Accepted` - seeded, won't be remediated).
- Spec: `examples/saucedemo/tests/ui/seeded-accounts.spec.ts`

`SC-009` is intentionally unused - reserved for `performance_glitch_user` if a
non-flaky way to assert its slowness is ever found (see "Not covered" below).

### SC-011 - The empty login page matches its visual baseline

- Risk: `R-008` · Priority: `P2` · Technique: Claims · Oracle: Product consistency
- Preconditions: guest
- Test case: 1) Open the login page -> expect: matches the committed baseline screenshot (desktop/tablet/mobile)
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/visual/login.spec.ts`

### SC-012 - The product grid matches its visual baseline

- Risk: `R-008` · Priority: `P2` · Technique: Claims · Oracle: Product consistency
- Preconditions: logged in as `standard_user`
- Test case: 1) Open the inventory page -> expect: matches the committed baseline screenshot
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/visual/inventory.spec.ts`

### SC-013 - The cart with two items matches its visual baseline

- Risk: `R-008` · Priority: `P2` · Technique: Claims · Oracle: Product consistency
- Preconditions: logged in as `standard_user`, two items added to the cart
- Test case: 1) Open the cart page -> expect: matches the committed baseline screenshot
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/visual/cart.spec.ts`

### SC-014 - The checkout information step matches its visual baseline

- Risk: `R-008` · Priority: `P2` · Technique: Claims · Oracle: Product consistency
- Preconditions: logged in as `standard_user`, one item in cart, on checkout step one
- Test case: 1) Reach checkout step one -> expect: matches the committed baseline screenshot
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/visual/checkout.spec.ts`

### SC-015 - The checkout overview step matches its visual baseline

- Risk: `R-008` · Priority: `P2` · Technique: Claims · Oracle: Product consistency
- Preconditions: logged in as `standard_user`, one item in cart, info submitted on step one
- Test case: 1) Reach checkout step two -> expect: matches the committed baseline screenshot
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/visual/checkout.spec.ts`

### SC-016 - The empty login form asks for a username

- Risk: `R-001` · Priority: `P2` · Technique: Boundary values (empty input) · Oracle: Explainability
- Preconditions: guest, login page
- Test case: 1) Submit with both fields empty -> expect: accessible error "Username is required"; no navigation to inventory
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/login.spec.ts`

### SC-017 - A wrong password is refused with a clear message

- Risk: `R-001` · Priority: `P1` · Technique: Equivalence classes (invalid) · Oracle: Explainability
- Preconditions: guest, `standard_user`
- Test case: 1) Log in with a wrong password -> expect: accessible error "Username and password do not match any user"; no navigation to inventory
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/login.spec.ts`

### SC-018 - A username with no password asks for a password

- Risk: `R-001` · Priority: `P2` · Technique: Boundary values (empty input) · Oracle: Explainability
- Preconditions: guest, `standard_user`
- Test case: 1) Submit with an empty password -> expect: accessible error "Password is required"; no navigation to inventory
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/login.spec.ts`

### SC-019 - Checkout step one refuses a missing first name

- Risk: `R-003` · Priority: `P1` · Technique: Boundary values (empty input) · Oracle: Explainability
- Preconditions: logged in, one item in cart, on checkout step one
- Test case: 1) Fill last name and postal code, leave first name empty, continue -> expect: accessible error "Error: First Name is required"; still on step one
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/checkout.authenticated.spec.ts`

### SC-020 - Checkout step one refuses a missing last name

- Risk: `R-003` · Priority: `P1` · Technique: Boundary values (empty input) · Oracle: Explainability
- Preconditions: logged in, one item in cart, on checkout step one
- Test case: 1) Fill first name and postal code, leave last name empty, continue -> expect: accessible error "Error: Last Name is required"; still on step one
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/checkout.authenticated.spec.ts`

### SC-021 - Checkout step one refuses a missing postal code

- Risk: `R-003` · Priority: `P1` · Technique: Boundary values (empty input) · Oracle: Explainability
- Preconditions: logged in, one item in cart, on checkout step one
- Test case: 1) Fill first and last name, leave postal code empty, continue -> expect: accessible error "Error: Postal Code is required"; still on step one
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/checkout.authenticated.spec.ts`

### SC-022 - The product list still works when every product image fails to load

- Risk: `R-009` · Priority: `P2` · Technique: Fault injection (blocked image requests) · Oracle: Purpose
- Preconditions: logged in as `standard_user`, every image request dropped (`abortRequestsOfType`, by resource type, because the image paths change)
- Test case: 1) Open the inventory page -> expect: every product image fails to load, product names are listed and images keep a non-empty alt text 2) Add the backpack -> expect: cart badge shows "1"
- Decision: `Automate`
- Spec: `examples/saucedemo/tests/ui/inventory.authenticated.spec.ts`

## Exploratory charters

- `CH-001` (`problem_user`, `visual_user`, `performance_glitch_user`,
  `error_user` accounts) - executed 2026-11-14. Findings: `problem_user` ->
  `SC-008`/`DEF-002`; `error_user` -> `SC-010`/`DEF-003`;
  `performance_glitch_user` confirmed slow (not automated, see below);
  `visual_user`'s backpack image renders at a different width (262px) than
  the other 5 products (159px) at the same viewport - confirmed, needs a
  screenshot baseline to assert reliably, not a bounding-box heuristic.
- `CH-002` (open) - landmark roles on inventory/cart/checkout pages, 15 min
  timebox, to discover whether `header`/`nav`/`footer`/`main` roles are
  present post-login.

## Not covered

| Item                                      | Reason                                                                                                               | Revisit when                                                                        |
| :---------------------------------------- | :------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| `performance_glitch_user` timing          | Confirmed slow (`CH-001`); a fixed threshold would be flaky across CI runners for a risk with no production exposure | A non-flaky way to assert it is found, or a real perf budget is applied             |
| `visual_user` layout difference           | Confirmed (`CH-001`); needs a screenshot baseline, not a bounding-box heuristic                                      | The visual regression suite exists (Phase 4 of the shipped v1 plan, in git history) |
| API, visual, audit suites for this target | No API exists; visual/audit intentionally out of scope for this pass                                                 | If this target is kept as a long-term suite rather than a portability proof         |
| Sort options beyond "Price (low to high)" | Low risk, redundant with `SC-007`'s technique                                                                        | If a sort-specific defect is ever reported                                          |

## Confidence Log

### 2026-11-14 - Stage 1 - Explore (`CH-001`)

- Status: Needs review
- Confidence: 7
- Unknowns: whether `DEF-002` (the identical placeholder image) also affects
  the cart or product-detail pages, not checked - only the inventory page was
  verified.
- Rationale: every finding (`problem_user`'s image, `error_user`'s exception,
  `performance_glitch_user`'s timing, `visual_user`'s layout) was confirmed by
  a live observation - DOM inspection, a network trace, or a console error -
  not inferred. Held back from High because of the one unchecked
  generalization above.

### 2026-11-14 - Stage 2/3 - Scenarios, Test cases

- Status: Done
- Confidence: 9
- Unknowns: none.
- Rationale: `SC-008`/`SC-010` were written directly from the Stage 1
  observations above, each with a concrete test case and a traced `DEF-ID`.
  `SC-001`-`SC-007` were migrated unchanged in substance from the
  previously-verified workbook (risk, priority, technique, and oracle
  preserved exactly). `performance_glitch_user`/`visual_user` are a decided
  exclusion with a stated reason, not an open unknown.

### 2026-11-14 - Stage 4 - Test automation (`SC-011`-`SC-015`, visual suite)

- Status: Done
- Confidence: 9
- Unknowns: none.
- Rationale: `R-008` and `SC-011`-`SC-015` trace directly to the already-open
  gap this stage was scoped to close (Phase 4 of the shipped v1 plan, in git history); baselines were
  generated and re-verified in Docker specifically to avoid the
  arm64-laptop-vs-amd64-CI rendering mismatch, not assumed safe. The one
  remaining unknown - whether the new CI matrix entry actually passes on a
  real `ubuntu-latest` run, not just locally in Docker - was closed by
  PR #5 (`gh pr checks`): `test (visual, visual, chromium webkit)` passed
  alongside every other leg.
