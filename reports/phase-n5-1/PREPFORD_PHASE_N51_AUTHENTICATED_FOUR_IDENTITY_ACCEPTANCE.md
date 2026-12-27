# PREPFORD PHASE N.5.1 — AUTHENTICATED FOUR-IDENTITY ACCEPTANCE

**Date:** 2026-12-27  
**Command:** `PREPFORD_QA_BASE_URL=https://www.prepford.com npm run qa:auth`  
**Exit Code:** `1`  
**Summary:** `Total: 4 | Passed: 0 | Failed: 0 | Blocked: 4`  
**Classification:** **BLOCKED (`BLOCKED_EXTERNAL`)**

---

## 1. Identity Execution Results

| Scenario ID | Identity | Pathway & Tier | Status | Failure Class | Detail |
|---|---|---|---|---|---|
| `E-RN_FREE` | RN Free | `NCLEX_RN`, `free` | `BLOCKED` | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_RN_FREE_EMAIL`, `PREPFORD_QA_RN_FREE_PASSWORD` |
| `E-RN_SUBSCRIBED` | RN Subscribed | `NCLEX_RN`, `subscribed` | `BLOCKED` | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_RN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| `E-PN_FREE` | PN Free | `NCLEX_PN`, `free` | `BLOCKED` | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_PN_FREE_EMAIL`, `PREPFORD_QA_PN_FREE_PASSWORD` |
| `E-PN_SUBSCRIBED` | PN Subscribed | `NCLEX_PN`, `subscribed` | `BLOCKED` | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_PN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |

## 2. Browser QA Authenticated Scenarios (`npm run qa:browser`)

In both local (`http://127.0.0.1:3099`) and live (`https://www.prepford.com`) runs of `npm run qa:browser`:
- `AUTH-RN-FREE-01`: `SKIP [CONFIGURATION_FAILURE]`
- `AUTH-RN-SUB-01`: `SKIP [CONFIGURATION_FAILURE]`
- `AUTH-PN-FREE-01`: `SKIP [CONFIGURATION_FAILURE]`
- `AUTH-PN-SUB-01`: `SKIP [CONFIGURATION_FAILURE]`

## 3. Verification Boundary

- Automated unit/contract tests for login pathway resolution, BFF session/entitlement checks, and Free Access usage guard passed in `npm test` (290/290).
- Live authenticated learner acceptance across all 4 identities and learner history (`/dashboards/${slug}/vista/assessment/exams/reports/distinct`) remains **externally blocked** until the 4 QA accounts are provisioned.
