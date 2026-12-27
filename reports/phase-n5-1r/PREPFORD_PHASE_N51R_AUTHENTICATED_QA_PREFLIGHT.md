# PrepFord Phase N.5.1-R — Authenticated QA Preflight

**Phase:** N.5.1-R  
**Command Run:** `npm run qa:preflight` (`npx tsx tests/qa/qa-preflight.ts`)  
**Status:** **BLOCKED** (`EXTERNAL ADMINISTRATOR ACTION REQUIRED`, exit code `1`)

---

## 1. Preflight Execution Results

| Check ID | Label | Status | Detail |
|---|---|---|---|
| `INFRA-FILES` | QA test infrastructure files | PASS | All 3 QA harness files present (`tests/browser-qa.spec.ts`, `tests/qa/qa-config.ts`, `tests/qa/authenticated-acceptance.spec.ts`) |
| `INFRA-BROWSER` | Chromium/Chrome/Edge executable | PASS | Detected at `C:\Program Files\Google\Chrome\Application\chrome.exe` |
| `CFG-BASE-URL` | Application base URL | PASS | Configured (`http://127.0.0.1:3000` default; overridable via `PREPFORD_QA_BASE_URL=https://www.prepford.com`) |
| `CFG-ID-RN_FREE` | QA Identity: RN Free (`NCLEX_RN`, `free`) | BLOCKED | Missing `PREPFORD_QA_RN_FREE_EMAIL`, `PREPFORD_QA_RN_FREE_PASSWORD` |
| `CFG-ID-RN_SUBSCRIBED` | QA Identity: RN Subscribed (`NCLEX_RN`, `subscribed`) | BLOCKED | Missing `PREPFORD_QA_RN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| `CFG-ID-PN_FREE` | QA Identity: PN Free (`NCLEX_PN`, `free`) | BLOCKED | Missing `PREPFORD_QA_PN_FREE_EMAIL`, `PREPFORD_QA_PN_FREE_PASSWORD` |
| `CFG-ID-PN_SUBSCRIBED` | QA Identity: PN Subscribed (`NCLEX_PN`, `subscribed`) | BLOCKED | Missing `PREPFORD_QA_PN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |
| `CFG-SUPPORT-DEST` | Authorized QA Support destination | BLOCKED | Missing `PREPFORD_QA_SUPPORT_DESTINATION` |

---

## 2. Exact Required Environment Variables (Derived from `tests/qa/qa-config.ts`)

All 9 required environment variables are missing from the runtime environment:

1. `PREPFORD_QA_RN_FREE_EMAIL` — Email for dedicated `NCLEX_RN` Free learner identity (`rn_free`).
2. `PREPFORD_QA_RN_FREE_PASSWORD` — Password for `rn_free`.
3. `PREPFORD_QA_RN_SUBSCRIBED_EMAIL` — Email for dedicated `NCLEX_RN` Subscribed learner identity (`rn_subscribed`).
4. `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` — Password for `rn_subscribed`.
5. `PREPFORD_QA_PN_FREE_EMAIL` — Email for dedicated `NCLEX_PN` Free learner identity (`pn_free`).
6. `PREPFORD_QA_PN_FREE_PASSWORD` — Password for `pn_free`.
7. `PREPFORD_QA_PN_SUBSCRIBED_EMAIL` — Email for dedicated `NCLEX_PN` Subscribed learner identity (`pn_subscribed`).
8. `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` — Password for `pn_subscribed`.
9. `PREPFORD_QA_SUPPORT_DESTINATION` — Authorized, non-production-disruptive QA email address for Message Support delivery verification.

Optional overrides supported by `tests/qa/qa-config.ts` / `tests/qa/qa-preflight.ts`:
- `PREPFORD_QA_BASE_URL` (set to `https://www.prepford.com` for production acceptance)
- `PREPFORD_QA_CHROME_PATH` (auto-detected)

---

## 3. Administrator Provisioning Handoff

1. Provision **four distinct learner accounts** on the backend (`https://explicitbackend.com`) with distinct email addresses (the harness rejects shared emails across identities):
   - `rn_free`: `NCLEX_RN` pathway, `free` tier (no active subscription)
   - `rn_subscribed`: `NCLEX_RN` pathway, `subscribed` tier (active RN subscription)
   - `pn_free`: `NCLEX_PN` pathway, `free` tier (no active subscription)
   - `pn_subscribed`: `NCLEX_PN` pathway, `subscribed` tier (active PN subscription)
2. Authorize a safe QA support destination email and supply it in `PREPFORD_QA_SUPPORT_DESTINATION`.
3. Inject all 9 variables via approved secret management (do not commit to `.env*` or source files).
4. Validate readiness with:
   ```powershell
   npm run qa:preflight
   ```
5. Once `qa:preflight` exits `0` (`CONFIGURATION READY`) and Vercel production serves `23bb413c252f3f47728207c8683182aaff05f1fd`, execute:
   ```powershell
   $env:PREPFORD_QA_BASE_URL = "https://www.prepford.com"
   npm run qa:auth
   ```
