# BillPay practice API: Defect Ledger

- **Target Application**: BillPay practice API (third party)
- **Target URL**: `https://billpay-api.gauravkhurana-practice-api.workers.dev`
- **Environment**: the target file `examples/billpay/billpay.target.ts`
- **Created**: December 4, 2026
- **Status**: Active Ledger
- **Defect tool**: none

Record format, severity, levels, oracle names and statuses are defined in `docs/templates/DEFECT_LEDGER.template.md` and `docs/templates/README.md`.

---

## 1. Rules

Logging rules are in section 1 of `docs/templates/DEFECT_LEDGER.template.md`.

---

## 2. Summary Table

| Defect ID | Title                                                                       | Severity | Level | Oracle         | Found by           | Status   | Ticket key |
| :-------- | :-------------------------------------------------------------------------- | :------- | :---- | :------------- | :----------------- | :------- | :--------- |
| `DEF-005` | Payments are declined (`BANK_DECLINED`) with no documented cause or trigger | Medium   | API   | Explainability | Baseline, v2 Ph. 3 | Accepted | none       |

Third-party service: it will not be fixed from this repository. Owner approved 2026-12-04.

---

## 3. Detailed record

### DEF-005: payments are declined with no documented cause or trigger

- **User impact**: a payer's valid request is declined, the bill stays `pending`, and nothing says when or why a retry would work. A client that checks only the HTTP status would believe the payment succeeded.
- **Scope**: new payments for a new user, bill and payment method; no input that triggers it is known.

Observed 2026-12-04:

- Service-wide payment list: 74 of 685 `failed` (about 11%; 587 `completed`, 24 `refunded`), all `{"code": "BANK_DECLINED", "reason": "Payment declined by bank"}`.
- Probe of 20 new bills: 3 payments `failed`, and those bills stayed `pending` for 60 s.
- Some bills show a `failed` payment followed by a `completed` one, so paying again can work.
- No documentation of the declines was found in the repository, the API root, `/v1/simulate` or `/v1/query-schema`.

CI failures, matched to payments by time (each failed about 10 s after the decline; the CI logs do not print bill IDs):

| CI run                    | Payment        | Bill            | Declined at (UTC)   |
| :------------------------ | :------------- | :-------------- | :------------------ |
| 47410252141, first try    | `pay-fe5c19a2` | `bill-ee8afb43` | 2026-12-04 19:38:23 |
| 47410252141, retry        | `pay-7931a1f7` | `bill-85e2d35e` | 2026-12-04 19:38:40 |
| 47420762543, baseline job | `pay-58bf312a` | `bill-2090767c` | 2026-12-04 20:40:18 |

Saved response: [`evidence/DEF-005-payment.json`](evidence/DEF-005-payment.json) (the first row).

Reproduce. Read the saved case (the public service may reset its data):

```sh
curl -s -H 'X-API-Key: demo-api-key-123' https://billpay-api.gauravkhurana-practice-api.workers.dev/v1/payments/pay-fe5c19a2
```

Meet a new decline (about 1 run in 10; creates data on the service):

```sh
TARGET=billpay npx playwright test --config=config/playwright.api.config.ts billing-lifecycle
```

How the tests handle it: `examples/billpay/helpers/payment.helper.ts` (`D-030`) pays a declined payment once more, annotates the test `payment-retry`, and fails the test on a second decline. At the observed 11% decline rate, a run that pays once fails about 1% of the time on this defect; that is the visible cost, not masked.
