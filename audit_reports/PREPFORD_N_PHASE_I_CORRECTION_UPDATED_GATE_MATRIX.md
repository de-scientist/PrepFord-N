# PREPFORD-N — PHASE I CORRECTION: UPDATED RELEASE GATE MATRIX

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Reassessment Date (UTC):** `2026-12-02`
- **Canonical Backend URL Verified:** `https://explicitbackend.com`

---

## 1. Updated Release Gate Matrix (`G-01` through `G-13`)

| Gate ID | Description | Prior Phase I Status | Phase I Correction Evidence Classification | Evidence Breakdown (Direct vs Inherited vs Missing) | Responsible Owner(s) | Updated Gate Status | Release Impact |
|---|---|---|---|---|---|---|---|
| **G-01** | Production HTTPS/TLS migration | `OPEN` *(All external HTTPS `MISSING`)* | **PARTIALLY VERIFIED** | **Direct:** `https://explicitbackend.com` DNS (`108.61.9.189`), strict `TLSv1.3`, Let's Encrypt SAN cert (`82` days left), `/health` `200 OK`, read-only API contracts & app transport guard `VERIFIED`. **Inherited:** Port `8008` returned `HTTP 200` (`FAILED`). **Missing:** Port `8008` restriction confirmation & production env config cutover (`.env.local` still uses `http://108.61.9.189:8008`). | Infrastructure Owner + Application Team (env cutover) | **OPEN** | **Blocker** |
| **G-02** | Historical log incident (`10644baf`..`345431e4`) | `OPEN` | **PARTIALLY VERIFIED** | **Inherited:** Local logging hygiene (`SEC-01`, `SEC-02`, `SESS-02`, `DEF-F-02`/`04`/`08`) `VERIFIED`. **Missing:** External log-sink inventory, historical audit, exposure assessment, IAM containment, purge/retention receipts, revocation/rotation disposition, and signed Security Lead closure. | Security Lead + Infrastructure Owner | **OPEN** | **Blocker** |
| **G-03** | Authenticated RN acceptance (`AUTH-RN-01`) | `BLOCKED` | **BLOCKED BY CREDENTIALS** | **Direct:** Canonical HTTPS backend, RN program (`id: 8`), RN exam library (`20` items), RN subscription tiers (`3` plans) `VERIFIED`. **Missing:** Approved non-production RN account (`QA_RN_*=False`) and live authenticated RN workflow execution. | QA / Product Owner + Backend Owner | **BLOCKED** | **Blocker** |
| **G-04** | Authenticated PN acceptance (`AUTH-PN-01`) | `BLOCKED` | **BLOCKED BY CREDENTIALS** | **Direct:** Canonical HTTPS backend, PN program (`id: 7`), PN exam library (`20` items), PN subscription tiers (`3` plans) `VERIFIED`. **Missing:** Approved non-production PN account (`QA_PN_*=False`) and live authenticated PN workflow execution. | QA / Product Owner + Backend Owner | **BLOCKED** | **Blocker** |
| **G-05** | Subscribed account acceptance | `BLOCKED` | **BLOCKED BY CREDENTIALS** | **Direct:** RN/PN subscription item catalogue `VERIFIED`. **Inherited:** BFF launch delegation unit-tested (`LAUNCH-01`). **Missing:** Approved non-prod subscribed account (`QA_SUB_*=False`) and live subscribed exam launch / tamper verification. | QA / Product Owner + Backend Owner | **BLOCKED** | **Blocker** |
| **G-06** | Unsubscribed account acceptance | `BLOCKED` | **BLOCKED BY CREDENTIALS** | **Inherited:** BFF `402`/`403` pass-through and pre-checkout disclosure unit-tested (`LAUNCH-01`, `Decision C`). **Missing:** Approved non-prod unsubscribed account (`QA_UNSUB_*=False`) and live `402`/`403` gating / tamper verification. | QA / Product Owner + Backend Owner | **BLOCKED** | **Blocker** |
| **G-07** | Live pathway & learner isolation | `UNVERIFIED` | **PARTIALLY VERIFIED** | **Direct:** RN vs PN exam library & subscription item separation `VERIFIED`; **Security Finding:** backend `/subscription/packages/list/absolute` & `/exams/results/list/absolute` returned `200` unauthenticated (zero PII recorded). **Inherited:** Unit/BFF isolation (`ISO-01`..`03`, `STUDY-01`, `SM2-02`, `DEF-F-01`) `VERIFIED`. **Missing:** Live authenticated RN/PN & Learner A/B isolation probes (`QA_*=False`). | QA / Security Lead / Backend Owner | **UNVERIFIED** | **Blocker** |
| **G-08** | Post-TLS security revalidation | `CLOSED — LOCAL ONLY; POST-TLS PENDING` | **PARTIALLY VERIFIED** | **Direct:** Canonical `TLSv1.3` cert/SAN, no HTTP fallback in `src/`, server-side tenant headers, manual redirect on auth/session/results, and client-side URL non-exposure `VERIFIED`; noted missing HSTS header on `/health` and missing `verifyLearnerSession` on `subscription/package/route.ts` `GET`. **Inherited:** Local security test suite (`64/64`) `VERIFIED`. **Missing:** Live authenticated cookie/session validation, remediation/review of `subscription/package` `GET`, and formal Security Lead disposition on non-`HttpOnly` cookies. | Security Lead + Application Security Reviewer | **CLOSED — LOCAL ONLY; POST-TLS PARTIAL / PENDING** | **Blocker** |
| **G-09** | Automated & build verification | `CLOSED (Local)` | **VERIFIED (Local)** | **Direct:** Verified zero source or test files modified since Phase I (`2026-12-02T10:12:36Z`). **Inherited (Still Applicable):** `npm test` (`64/64`), `npx tsc --noEmit` (`0` errors), `npm run lint` (`0` warnings/errors), `git diff --check` (clean), `npm run build` (`436/436` pages). **Missing:** Live HTTPS browser QA (`npm run qa:browser`) against `https://explicitbackend.com` with QA credentials. | Release Engineering | **CLOSED (Local)** | Satisfied (Local) |
| **G-10** | CAT IRT backend contract | `CLOSED — NON-BLOCKING` | **VERIFIED (Honest Limitation)** | **Inherited + Reconciled:** No hosted CAT IRT endpoint exists (`BLOCKED BY BACKEND CONTRACT INFORMATION`); honest `Backend Pending` UI preserved. | Backend Owner | **CLOSED — NON-BLOCKING** | Non-Blocking |
| **G-11** | SM-2 persistence backend contract | `CLOSED — NON-BLOCKING` | **VERIFIED (Honest Limitation)** | **Direct + Inherited:** `OPTIONS /api/castoline/strata/study/flashcards/review` returned `302` restoration redirect (`BLOCKED BY BACKEND CONTRACT INFORMATION`); honest HTTP `501` & `In-Session SM-2 Mode` preserved. | Backend Owner | **CLOSED — NON-BLOCKING** | Non-Blocking |
| **G-12** | Formal Security Lead approval | `OPEN` | **MISSING** | **Missing:** No signed Security Lead approval covering `G-02`, `G-07`, `G-08`, non-`HttpOnly` cookies, HSTS, or backend unauth read findings. | Security Lead | **OPEN** | **Blocker** |
| **G-13** | Release governance authorization | `OPEN` | **MISSING** | **Missing:** No signed Release Manager / Repository Owner authorization (`PREPFORD_N_PHASE_H_RELEASE_GOVERNANCE_PACKAGE.md` remains unsigned). | Release Manager / Repository Owner | **OPEN** | **Blocker** |

---

## 2. Gate Progression Summary

- **Improved / Corrected in Phase I Correction:**
  - `G-01`: Advanced from *all external HTTPS missing / raw-IP `EPROTO`* to **Canonical HTTPS/TLS 1.3 + Let's Encrypt + `/health` `200 OK` + read-only API contracts `VERIFIED`**, leaving only port `8008` restriction (`Infrastructure Owner`) and production env cutover (`SKEW_LINE_DOTNET_BASE_URL=https://explicitbackend.com`).
  - `G-03`–`G-06`: No longer blocked by missing HTTPS backend availability; now solely blocked by **missing non-production QA credentials** and production HTTPS env cutover.
  - `G-08`: Advanced to **Post-TLS Partial**, with canonical TLS 1.3, transport guards, server-side tenant headers, and zero HTTP fallback verified; newly identified `subscription/package` `GET` auth gap and HSTS absence added to `G-08`/`G-12` review items.
- **Unchanged Local / Non-Blocking Gates:**
  - `G-09` (`CLOSED — Local`), `G-10` (`CLOSED — NON-BLOCKING`), `G-11` (`CLOSED — NON-BLOCKING`).
- **Remaining Mandatory Blockers:**
  - `G-01` (port `8008` restriction + prod env cutover), `G-02` (external log incident), `G-03`–`G-07` (authenticated QA & live isolation), `G-08` (post-TLS completion & cookie disposition), `G-12` (Security Lead approval), `G-13` (Release Manager/Repository Owner authorization).
