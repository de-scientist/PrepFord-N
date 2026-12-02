# PREPFORD-N — PHASE I AUTOMATED REGRESSION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(verified untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Execution Date (UTC):** `2026-12-02`
- **Gate Covered:** `G-09` (Automated & Build Verification)
- **Responsible Owner:** Release Engineering / QA Automation Lead
- **Evidence Classification:** **VERIFIED (Local Regression & Build) / BLOCKED (HTTPS Browser QA)**
- **Gate Status:** **CLOSED (Local Baseline Verified; HTTPS Browser QA Pending `G-01` & QA Credentials)**

---

## 1. Phase I-H Command Execution Summary

All five mandatory local verification commands were freshly executed on the unchanged application working tree:

| Command | Exit Code | Duration | Test Count | Failures | Skipped | Browser Errors | Unexpected HTTP 5xx | Generated Routes |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| `npm test` | `0` | `18.75s` *(runner `10.38s`)* | `64` | `0` | `0` | `N/A` | `0` | `N/A` |
| `npx tsc --noEmit` | `0` | `39.42s` | `N/A` | `0` | `0` | `N/A` | `N/A` | `N/A` |
| `npm run lint` | `0` | `12.71s` | `N/A` | `0` | `0` | `N/A` | `N/A` | `N/A` |
| `git diff --check` | `0` | `0.37s` | `N/A` | `0` | `0` | `N/A` | `N/A` | `N/A` |
| `npm run build` | `0` | `865.58s` *(compile `113s`)* | `N/A` | `0` | `0` | `N/A` | `N/A` | **`436/436` static pages** *(Middleware `34.6 kB`, Shared JS `102 kB`)* |

### Key Verification Notes
- **`npm test`**: All `64` unit/integration tests passed (`0` failed, `0` skipped, `0` cancelled), covering Gates A–C, Phase A–B NCLEX scope enforcement, Phase C security & BFF remediation (`SEC-01`..`03`, `DEF-01`..`04`), Phase D HTTPS/TLS & session hardening (`HTTPS-01`..`07`, `SESS-01`..`04`), Phase E isolation/analytics/CAT/SM-2 (`ISO-01`..`03`, `DASH-01`..`03`, `SM2-01`..`03`), Phase F hardening (`DEF-F-01`..`09`), Decisions A–C, and Parity Checks 1–7.
- **`npx tsc --noEmit`**: Exited `0` with `0` TypeScript errors.
- **`npm run lint`**: Exited `0` (`✔ No ESLint warnings or errors`).
- **`git diff --check`**: Exited `0` with zero whitespace errors or conflict markers (standard Windows LF/CRLF informational notices only).
- **`npm run build`**: Exited `0`, compiled in `113s`, generated `436/436` static pages, Middleware `34.6 kB`, First Load JS shared `102 kB`.

---

## 2. Browser QA Suite Against Approved HTTPS Configuration

| Suite | Status | Passed | Failed | Unexecuted / Skipped | Browser Errors | Unexpected HTTP 5xx |
|---|---|---:|---:|---:|---|---|
| Live HTTPS Browser QA (`npm run qa:browser` against approved HTTPS backend) | **UNEXECUTED (BLOCKED BY `G-01` & MISSING QA CREDS)** | `0` | `0` | `All authenticated & live-HTTPS checks` | `N/A` | `N/A` |
| Reconciled Phase G Unauthenticated Baseline (`.tmp-qa/browser-qa-results.json`, `http://127.0.0.1:3099`) | **RECONCILED (LOCAL UNAUTHENTICATED ONLY)** | `23` | `0` | `2` (`AUTH-RN-01`, `AUTH-PN-01`) | Expected transport-guard `500`s when `.env.local` has plaintext HTTP in `NODE_ENV=production` | `0` unexpected *(all `500`s were intentional `backendTransport.ts` HTTP rejections)* |

Per Phase I governance, skipped or unexecuted authenticated tests are **not** counted as passed.

---

## 3. Non-Blocking Backend Limitations Re-Verified (`G-10`, `G-11`)

- **`G-10` (CAT IRT):** Honest `Backend Pending` UI preserved (`RN-CAT-01` baseline; zero simulated adaptive exam or fabricated IRT/theta results). Remains **CLOSED — NON-BLOCKING** (`VERIFIED`).
- **`G-11` (SM-2 Persistence):** Honest HTTP `501` persistence contract and `In-Session SM-2 Mode` disclosure re-verified in `npm test` (`SM2-01`..`SM2-03`). Remains **CLOSED — NON-BLOCKING** (`VERIFIED`).
