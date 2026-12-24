# PREPFORD PHASE N.4.14 — QA PREFLIGHT AND IDENTITY READINESS

**Phase:** N.4.14  
**Command:** `npm run qa:preflight` (`PREPFORD_QA_BASE_URL=http://127.0.0.1:3099`)  
**Exit Code:** `1`  
**Classification:** `EXTERNAL ADMINISTRATOR ACTION REQUIRED`

---

## 1. Preflight Check Results

| Check ID | Label | Status | Detail |
|---|---|---|---|
| `INFRA-FILES` | QA test infrastructure files | **PASS** | All 3 QA harness files present |
| `INFRA-BROWSER` | Chromium/Chrome/Edge browser executable | **PASS** | Detected at `C:\Program Files\Google\Chrome\Application\chrome.exe` |
| `CFG-BASE-URL` | Application base URL | **PASS** | Configured (`http://127.0.0.1:3099`) |
| `CFG-ID-RN_FREE` | QA Identity: RN Free (`NCLEX_RN`, `free`) | **BLOCKED** | Missing: `PREPFORD_QA_RN_FREE_EMAIL`, `PREPFORD_QA_RN_FREE_PASSWORD` |
| `CFG-ID-RN_SUBSCRIBED` | QA Identity: RN Subscribed (`NCLEX_RN`, `subscribed`) | **BLOCKED** | Missing: `PREPFORD_QA_RN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| `CFG-ID-PN_FREE` | QA Identity: PN Free (`NCLEX_PN`, `free`) | **BLOCKED** | Missing: `PREPFORD_QA_PN_FREE_EMAIL`, `PREPFORD_QA_PN_FREE_PASSWORD` |
| `CFG-ID-PN_SUBSCRIBED` | QA Identity: PN Subscribed (`NCLEX_PN`, `subscribed`) | **BLOCKED** | Missing: `PREPFORD_QA_PN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |
| `CFG-SUPPORT-DEST` | Authorized QA Support destination | **BLOCKED** | Missing: `PREPFORD_QA_SUPPORT_DESTINATION` |

---

## 2. Four-Identity Configuration Guarantees Verified

All 6 automated tests in [`tests/qa-preflight.test.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa-preflight.test.ts) (`QA-CONFIG-01` through `QA-CONFIG-06`) passed during `npm test`:
- Four identities remain independently configurable (`rn_free`, `rn_subscribed`, `pn_free`, `pn_subscribed`).
- Duplicate emails across identities are rejected.
- Placeholder and malformed values are rejected.
- Missing variables are reported by name only; secret values are never printed or serialized.
- No silent fallback occurs between RN and PN or between Free and Subscribed.
