# PREPFORD — PHASE N.4.8 SUBSCRIPTION INTEGRATION REPORT

**Date:** 2026-12-22  

## 1. BFF Subscription Routes (Code & Unit Tests)
- `src/app/api/nexus/dominion/subscription/item/route.ts`:
  - Defaults `parentTableName` to `"program"` when omitted and validates allowed values (`ALLOWED_PARENT_TABLE_NAMES`).
  - Enforces strict NCLEX-RN / NCLEX-PN pathway allowlist (`ALLOWED_PARENT_NAMES`) and filters non-NCLEX items (`isNclexSubscriptionName`).
  - Uses `fetchWithBackendRetry` for `GET` and returns `503` on `BackendTransportUnavailableError`.
- `src/app/api/nexus/dominion/subscription/package/route.ts`:
  - Enforces `verifyLearnerSession`, learner ownership matching (`matchRecordOwner`, `systemUserEntryMatchesLearner`), and NCLEX pathway isolation.

## 2. Live Probe & Authenticated Acceptance (`BE-03`)
- **Live Probe (`2026-12-22T13:35:18.442Z`):**
  - `GET .../subscription/items/list/distinct?fetchtype=distinct&parentName=NCLEX-RN&parentTableName=program` -> `ETIMEDOUT` (`514ms`).
  - `GET .../subscription/items/list/distinct?fetchtype=distinct&parentName=NCLEX-PN&parentTableName=program` -> `ETIMEDOUT` (`494ms`).
  - `GET .../subscription/packages/list/distinct?fetchtype=distinct` -> `400 {"success":false,"message":"Parent Table Name is Required ⚓"}` (`4307ms`).
- **Authenticated Subscription Entitlement & Checkout Verification:** **BLOCKED** — authorized test accounts unavailable and backend transport/5xx issues unresolved.
