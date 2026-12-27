# PREPFORD PHASE N.5.1 — QA INFRASTRUCTURE AND PREFLIGHT

**Date:** 2026-12-27  
**Command:** `npm run qa:preflight` (`npx tsx tests/qa/qa-preflight.ts`)  
**Exit Code:** `1`  
**Classification:** **EXTERNAL ADMINISTRATOR ACTION REQUIRED**

---

## 1. Preflight Check Results

| Check ID | Description | Status | Observed Detail |
|---|---|---|---|
| `INFRA-FILES` | QA test infrastructure files | `PASS` | All 3 QA harness files present (`tests/browser-qa.spec.ts`, `tests/qa/qa-config.ts`, `tests/qa/authenticated-acceptance.spec.ts`) |
| `INFRA-BROWSER` | Chromium/Chrome/Edge executable | `PASS` | Detected at `C:\Program Files\Google\Chrome\Application\chrome.exe` |
| `CFG-BASE-URL` | Application base URL | `PASS` | Configured (`http://127.0.0.1:3000` default; overridden via `PREPFORD_QA_BASE_URL` for `3099` and `https://www.prepford.com`) |
| `CFG-ID-RN_FREE` | QA Identity: RN Free (`NCLEX_RN`, `free`) | `BLOCKED` | Missing `PREPFORD_QA_RN_FREE_EMAIL`, `PREPFORD_QA_RN_FREE_PASSWORD` |
| `CFG-ID-RN_SUBSCRIBED` | QA Identity: RN Subscribed (`NCLEX_RN`, `subscribed`) | `BLOCKED` | Missing `PREPFORD_QA_RN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| `CFG-ID-PN_FREE` | QA Identity: PN Free (`NCLEX_PN`, `free`) | `BLOCKED` | Missing `PREPFORD_QA_PN_FREE_EMAIL`, `PREPFORD_QA_PN_FREE_PASSWORD` |
| `CFG-ID-PN_SUBSCRIBED` | QA Identity: PN Subscribed (`NCLEX_PN`, `subscribed`) | `BLOCKED` | Missing `PREPFORD_QA_PN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |
| `CFG-SUPPORT-DEST` | Authorized QA Support destination | `BLOCKED` | Missing `PREPFORD_QA_SUPPORT_DESTINATION` |

## 2. Unit Test Coverage for QA Infrastructure

- `QA-CONFIG-01` through `QA-CONFIG-06` passed in `npm test` (290/290 total), verifying placeholder rejection, duplicate-identity rejection, no cross-tier/pathway fallback, and secret non-leakage.
