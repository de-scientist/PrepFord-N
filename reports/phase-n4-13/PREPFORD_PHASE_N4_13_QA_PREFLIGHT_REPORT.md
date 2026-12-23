# PREPFORD PHASE N.4.13 — QA PREFLIGHT REPORT

**Command:** `npm run qa:preflight` (`npx tsx tests/qa/qa-preflight.ts`)  
**Implementation:** [`tests/qa/qa-preflight.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa/qa-preflight.ts)  
**Unit Tests:** [`tests/qa-preflight.test.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa-preflight.test.ts) (6/6 passed)

---

## Live Preflight Execution Result

- **Classification:** `EXTERNAL ADMINISTRATOR ACTION REQUIRED`
- **Exit Code:** `1`

| Check ID | Label | Status | Detail |
|---|---|---|---|
| `INFRA-FILES` | QA test infrastructure files | **PASS** | All 3 QA harness files present (`tests/browser-qa.spec.ts`, `tests/qa/qa-config.ts`, `tests/qa/authenticated-acceptance.spec.ts`) |
| `INFRA-BROWSER` | Chromium/Chrome/Edge browser executable | **PASS** | Detected at `C:\Program Files\Google\Chrome\Application\chrome.exe` |
| `CFG-BASE-URL` | Application base URL | **PASS** | Configured (`http://127.0.0.1:3000`) |
| `CFG-ID-RN_FREE` | QA Identity: RN Free (`NCLEX_RN`, `free`) | **BLOCKED** | Missing: `PREPFORD_QA_RN_FREE_EMAIL`, `PREPFORD_QA_RN_FREE_PASSWORD` |
| `CFG-ID-RN_SUBSCRIBED` | QA Identity: RN Subscribed (`NCLEX_RN`, `subscribed`) | **BLOCKED** | Missing: `PREPFORD_QA_RN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| `CFG-ID-PN_FREE` | QA Identity: PN Free (`NCLEX_PN`, `free`) | **BLOCKED** | Missing: `PREPFORD_QA_PN_FREE_EMAIL`, `PREPFORD_QA_PN_FREE_PASSWORD` |
| `CFG-ID-PN_SUBSCRIBED` | QA Identity: PN Subscribed (`NCLEX_PN`, `subscribed`) | **BLOCKED** | Missing: `PREPFORD_QA_PN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |
| `CFG-SUPPORT-DEST` | Authorized QA Support destination | **BLOCKED** | Missing: `PREPFORD_QA_SUPPORT_DESTINATION` |

No secret values were printed or serialized.
