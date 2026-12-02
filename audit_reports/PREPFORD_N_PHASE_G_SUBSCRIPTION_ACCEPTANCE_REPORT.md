# PREPFORD-N — PHASE G SUBSCRIPTION ACCEPTANCE REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Verification Date (UTC):** `2026-12-02`
- **Gates:** `G-05` (Subscribed DIY Acceptance), `G-06` (Unsubscribed DIY Rejection)
- **Owners:** QA / Product Owner + Backend Engineering Owner + Infrastructure Owner
- **Status:** **BLOCKED / UNEXECUTED**

---

## 1. Account Provisioning & Preconditions

| Requirement | Status | Details |
|---|---|---|
| Authorized Non-Production **Unsubscribed** Learner Account | **NOT SUPPLIED** | No unsubscribed QA credentials provided in environment or configuration. |
| Authorized Non-Production **Subscribed** Learner Account | **NOT SUPPLIED** | No subscribed QA credentials provided in environment or configuration. |
| Production-Compliant HTTPS Backend (`G-01`) | **OPEN** | Plain HTTP backend `http://108.61.9.189:8008` is blocked by `NODE_ENV=production`. |
| Production Payments / Subscription Mutations | **NOT EXECUTED** | Strictly prohibited in Phase G; zero payment or subscription mutations performed. |

---

## 2. Server-Side Enforcement Code & Automated Test Verification

Direct inspection of `src/app/api/nexus/strata/assessment/exam/diy/route.ts` and fresh execution of `npm test` (`LAUNCH-01`, `BFF-DIY-01`) verified the local BFF enforcement design:

1. **Authentication Mandatory:** `POST /api/nexus/strata/assessment/exam/diy` invokes `verifyLearnerSession(req)` server-side and returns `HTTP 401` for unauthenticated callers (verified in live local browser QA check `BFF-DIY-01`).
2. **Strict Pathway Binding:** Validates `segment` / `pathway` against the NCLEX-RN / NCLEX-PN allowlist (`validateNclexPathwayParam`) and rejects cross-pathway launches (`HTTP 403`) whenever the backend session declares a different pathway.
3. **Parameter Bounds:** Enforces supported launch modes (`practice`, `tutor`, `review`, `exam`, `test`) and question counts (`1..300`).
4. **Authoritative Backend Subscription Gate:** Does **not** trust any browser-supplied `isSubscribed` flag. Forwards the authenticated learner's `x-casto-line` and `x-casto-badge` headers to `POST /api/castoline/strata/assessment/exams/diy/learning/store` with `redirect: "manual"` and preserves backend HTTP `402` / `403` subscription rejection status codes (`LAUNCH-01` passed).

---

## 3. Live End-to-End Acceptance Matrix

### 3.1 Unsubscribed Account (`G-06`)

| # | Scenario | Status | Reason |
|---|---|---|---|
| 1 | Authentication succeeds | **UNEXECUTED** | Test account not supplied; `G-01` open. |
| 2 | Learner dashboard accessible as designed | **UNEXECUTED** | Test account not supplied; `G-01` open. |
| 3 | Study Hub respects product access policy | **UNEXECUTED** | Test account not supplied; `G-01` open. |
| 4 | DIY launch subject to backend subscription gate | **UNEXECUTED** | Live backend `402`/`403` response not yet observed with real unsubscribed account. |
| 5 | Rejected launch represented accurately in UI | **UNEXECUTED** | Blocked. |
| 6 | No unauthorized backend exam session created | **UNEXECUTED** | Blocked. |
| 7 | No frontend-only bypass exists | **VERIFIED IN CODE / UNEXECUTED LIVE** | BFF delegates entitlement check to `.NET` backend (`LAUNCH-01`); live bypass probe pending test account. |

### 3.2 Subscribed Account (`G-05`)

| # | Scenario | Status | Reason |
|---|---|---|---|
| 1 | Authentication succeeds | **UNEXECUTED** | Test account not supplied; `G-01` open. |
| 2 | Subscription status obtained from authoritative backend | **UNEXECUTED** | Test account not supplied; `G-01` open. |
| 3 | Eligible DIY launch succeeds | **UNEXECUTED** | Test account not supplied; `G-01` open. |
| 4 | Correct RN or PN pathway retained | **UNEXECUTED** | Blocked. |
| 5 | Backend launch parameters accurate | **UNEXECUTED** | Blocked. |
| 6 | Learner accesses authorized exam workflow | **UNEXECUTED** | Blocked. |
| 7 | Failure handling never falsely indicates active subscription | **UNEXECUTED** | Blocked. |

---

## 4. Gate Decisions

- **Gate `G-05` (Subscribed DIY Acceptance):** **BLOCKED**
- **Gate `G-06` (Unsubscribed DIY Rejection):** **BLOCKED**
- **Release Impact:** Both gates **block production release approval** until executed against a verified HTTPS non-production backend with both account classes.
