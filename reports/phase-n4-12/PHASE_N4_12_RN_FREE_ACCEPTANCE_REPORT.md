# PHASE N.4.12 — RN FREE ACCEPTANCE REPORT (B1)

**Date:** 2026-12-23  
**Scenario:** B1 — NCLEX-RN Free Learner Journey  
**Overall Status:** **BLOCKED** (Live authenticated journey blocked by missing `PREPFORD_QA_RN_EMAIL` / `PREPFORD_QA_RN_PASSWORD`; unauthenticated guards and automated regression **PASS**)

## 1. Live Authenticated Checks
| Check | Status | Notes |
|---|---|---|
| Login & session establishment | **BLOCKED** | Authorized RN Free QA credentials not configured |
| RN dashboard & catalogue (authenticated) | **BLOCKED** | Requires active RN Free session |
| Assessment details, launch & navigation | **BLOCKED** | Requires active RN Free session |
| Free Access 10-question allowance & submission | **BLOCKED** | Requires active RN Free session |
| History, performance & logout | **BLOCKED** | Requires active RN Free session |

## 2. Supporting Unauthenticated & Automated Evidence
- `tests/browser-qa.spec.ts` (`AUTH-RN-01`): Reported `UNEXECUTED` because `PREPFORD_QA_RN_EMAIL` / `PREPFORD_QA_RN_PASSWORD` were not supplied.
- Unauthenticated BFF guards on `http://127.0.0.1:3100` and `https://www.prepford.com` verified (`BFF-ISO-01` HTTP `401`, `BFF-DIY-01` HTTP `401`, `BFF-DOC-01` HTTP `401`, `BFF-FC-01` HTTP `401`).
- Automated regression suite (`npm test`): `277/277` passed, including RN login pathway selection, RN/PN isolation, and Free Access unit/integration tests.
