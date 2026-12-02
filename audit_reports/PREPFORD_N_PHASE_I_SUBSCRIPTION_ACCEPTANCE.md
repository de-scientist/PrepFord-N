# PREPFORD-N — PHASE I SUBSCRIPTION ACCEPTANCE

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(verified untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Review Timestamp (UTC):** `2026-12-02T09:56:04Z`
- **Gates Covered:** `G-05` (Subscribed Account Acceptance), `G-06` (Unsubscribed Account Acceptance)
- **Responsible Owners:** QA / Product Owner + Backend Owner + Infrastructure Owner
- **Evidence Classification:** **MISSING** *(Live subscribed and unsubscribed acceptance unexecuted; BFF delegation and `402`/`403` pass-through remain unit-tested locally)*
- **Gate Statuses:** `G-05`: **BLOCKED (BLOCKER)** | `G-06`: **BLOCKED (BLOCKER)**

---

## 1. Execution Prerequisites Check

| Prerequisite | Status | Verification Method |
|---|---|---|
| Approved production HTTPS backend (`G-01`) | **MISSING (`G-01` OPEN)** | `.env.local` still points to plaintext `http://108.61.9.189:8008`. |
| Dedicated non-production subscribed account | **MISSING** | Safe environment check: `QA_SUB_EMAIL present: False`, `QA_SUB_PASSWORD present: False`. |
| Dedicated non-production unsubscribed account | **MISSING** | Safe environment check: `QA_UNSUB_EMAIL present: False`, `QA_UNSUB_PASSWORD present: False`. |

No real payment transactions were initiated, no customer subscriptions were altered, and no production accounts were substituted.

---

## 2. Gate `G-05` — Subscribed Account Acceptance Matrix

| # | Verification Requirement | Phase I Status | Classification | Notes |
|---|---|---|---|---|
| 1 | Authentication over approved HTTPS backend | **UNEXECUTED (BLOCKED)** | `MISSING` | Blocked by missing subscribed credentials and open `G-01`. |
| 2 | Backend-confirmed active subscription | **UNEXECUTED (BLOCKED)** | `MISSING` | Requires live backend entitlement response. |
| 3 | Authorized exam / DIY launch | **UNEXECUTED (BLOCKED)** | `MISSING` | Local BFF unit test (`LAUNCH-01`) verified; live launch unexecuted. |
| 4 | Correct pathway retention (`NCLEX_RN` / `NCLEX_PN`) | **UNEXECUTED (BLOCKED)** | `MISSING` | Blocked by missing credentials and open `G-01`. |
| 5 | Correct exam selection retention | **UNEXECUTED (BLOCKED)** | `MISSING` | Blocked by missing credentials and open `G-01`. |
| 6 | No client-controlled entitlement bypass (tamper check) | **UNEXECUTED (BLOCKED)** | `MISSING` | Local BFF unit test (`LAUNCH-01`) verified server-side delegation; live tamper test unexecuted. |

**`G-05` Verdict:** **BLOCKED** (`MISSING`).

---

## 3. Gate `G-06` — Unsubscribed Account Acceptance Matrix

| # | Verification Requirement | Phase I Status | Classification | Notes |
|---|---|---|---|---|
| 1 | Authentication over approved HTTPS backend | **UNEXECUTED (BLOCKED)** | `MISSING` | Blocked by missing unsubscribed credentials and open `G-01`. |
| 2 | Backend-confirmed inactive subscription | **UNEXECUTED (BLOCKED)** | `MISSING` | Requires live backend entitlement response. |
| 3 | Correct launch restriction | **UNEXECUTED (BLOCKED)** | `MISSING` | Local BFF unit test (`LAUNCH-01`) verified; live launch block unexecuted. |
| 4 | Appropriate subscription or checkout response | **UNEXECUTED (BLOCKED)** | `MISSING` | Pre-checkout disclosure unit-tested (`Decision C`); live checkout prompt unexecuted. |
| 5 | Correct backend `402`/`403` handling | **UNEXECUTED (BLOCKED)** | `MISSING` | BFF `402`/`403` pass-through unit-tested (`LAUNCH-01`); live backend contract unexecuted. |
| 6 | No unauthorized exam-content exposure | **UNEXECUTED (BLOCKED)** | `MISSING` | Requires live response-body inspection on denied launch attempts. |
| 7 | Manipulated client-side subscription state & invalid pathway/mode/exam parameters | **UNEXECUTED (BLOCKED)** | `MISSING` | Requires live authenticated tamper testing against approved HTTPS backend. |

**`G-06` Verdict:** **BLOCKED** (`MISSING`).

---

## 4. Exact Unblock & Closure Requirements

1. **Infrastructure Owner:** Close `G-01` (approved HTTPS backend).
2. **QA / Product Owner & Backend Owner:** Supply dedicated non-production subscribed and unsubscribed accounts via an approved secure channel and ensure backend entitlement state is configured.
3. **QA Automation Lead:** Independently execute and record `G-05` and `G-06` acceptance, including manipulated client-side subscription state and invalid pathway/mode/exam parameter probes, with sanitized browser and network evidence.
