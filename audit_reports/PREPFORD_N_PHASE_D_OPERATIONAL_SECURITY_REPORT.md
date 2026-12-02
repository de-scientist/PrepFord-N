# PREPFORD-N — PHASE D OPERATIONAL SECURITY HARDENING & RELEASE PREPARATION REPORT

- **Project:** PrepFord-N
- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Current Branch:** `main` (tracking `upstream/main`)
- **Baseline HEAD Commit:** `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Local Release Branch Pointer:** `release/prepford-phase-d-security-hardening` (created at `345431e4d69bee9d1cd06da3bfc0e96b08d25919` without switching branches)
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` (strictly read-only; untouched)
- **Date:** 2026-12-01
- **Operating Mode:** Controlled Local Implementation, Verification, Documentation, and Release Preparation
- **Production Deployment:** **NOT AUTHORIZED AND NOT PERFORMED**

---

## A. EXECUTIVE SUMMARY

### 1. Phase D Objectives
Phase D addressed the four operational security and release-governance workstreams identified after the Phase C independent review:
1. **Workstream A:** Historical credential and session-token log exposure assessment and incident-response runbook.
2. **Workstream B:** Backend HTTPS/TLS migration readiness, application-side HTTPS enforcement, and infrastructure migration runbook.
3. **Workstream C:** End-to-end session security assessment, safe application hardening, and session incident-response runbook.
4. **Workstream D:** Git remote reconciliation, complete release file inventory, local release branch preparation, and pull-request draft.

### 2. Work Completed Locally
- Verified Git repository state (`345431e4d69bee9d1cd06da3bfc0e96b08d25919`), confirmed zero divergence against live `origin/main` and `upstream/main`, and verified all three Phase C audit/remediation/review reports remain intact.
- Audited all API route logging and discovered **7 additional routes** still logging raw request payloads, response bodies, or session tokens (`recovery/password`, `recovery/social`, `social/onetap`, `logout`, `support/password`, `support/2fa`, `system/role`); sanitized all 7 routes.
- Implemented centralized backend transport validation (`src/lib/config/backendTransport.ts`) and wired `getBackendBaseUrl()` (`src/lib/api/api/api.ts`) to strictly enforce HTTPS in production (`NODE_ENV=production`) with zero insecure HTTP fallback.
- Hardened `GET /api/system/backends` to eliminate raw backend URL/IP disclosure.
- Added `redirect: "manual"` across sensitive authentication and system routes (`login`, `register`, `logout`, `recovery/password`, `recovery/social`, `social/onetap`, `support/password`, `support/2fa`, `system/role`) so credentials, session tokens, and `x-site-key` are never silently forwarded across untrusted redirects.
- Hardened cookie and clickjacking controls (`Secure` flag on `x-site-session` in `src/middleware.ts`, `Secure` flag alignment on cookie deletion, and `X-Frame-Options: DENY` / `CSP frame-ancestors 'none'` / `X-Content-Type-Options: nosniff` / `Referrer-Policy` in `next.config.ts`).
- Added `.env.example` (placeholders only) and 11 new Phase D behavioral/static regression tests (`tests/phase-d-security-hardening.test.ts`).
- Created local branch pointer `release/prepford-phase-d-security-hardening` at `345431e` without switching away from `main` or modifying the working tree.
- Authored all 5 required Phase D deliverables in `audit_reports/`.

### 3. Work Blocked / Pending External Authorization
- Live DNS, TLS certificate provisioning, reverse proxy/load balancer configuration, and firewall hardening on the hosted `.NET` backend (`108.61.9.189:8008`) — **requires Infrastructure Owner**.
- External production/staging log inspection, evidence preservation, and log purge/redaction — **requires Infrastructure Owner + Security Lead**.
- Server-side session invalidation / signing-key rotation / candidate password or PIN reset evaluation — **requires Backend Owner + Security Lead + Product/Legal**.
- Git staging, commit, push, PR opening, and production deployment — **requires separate explicit human authorization**.

### 4. Security Posture & Release Recommendation
- **Application Security Posture:** Strong and locally verified (`42/42` tests passing, `0` TypeScript errors, `0` ESLint warnings/errors, clean production build of all `431` routes).
- **Operational Readiness Verdict:** **2. CONDITIONALLY READY** (blocked on Infrastructure Owner TLS migration, external log incident response, and separate change-control/deployment authorization).

---

## B. HISTORICAL CREDENTIAL EXPOSURE (WORKSTREAM A)

Full incident-response procedures are documented in `audit_reports/PREPFORD_N_PHASE_D_HISTORICAL_LOG_INCIDENT_RUNBOOK.md`.

### 1. Affected Code Paths & Timeline
- **Origin Commit:** `10644baf777fbf6b683c0cb374ab6cc9862b751a` (`2026-11-24 09:00:06 +0300`, *"initialize the redesigned PrepFord application"*).
- **Persistence:** Vulnerable logging statements remained committed through `HEAD` (`345431e4d69bee9d1cd06da3bfc0e96b08d25919`). All Phase C and Phase D fixes reside in the uncommitted local working tree.
- **Phase C Sanitized Routes (5 files):** `src/app/api/auth/login/route.ts`, `src/app/api/auth/register/route.ts`, `src/app/api/auth/session/route.ts`, `src/app/api/users/user/route.ts`, `src/app/api/users/seed/route.ts`.
- **Additional Phase D Sanitized Routes (7 files):** `src/app/api/auth/recovery/password/route.ts`, `src/app/api/auth/recovery/social/route.ts`, `src/app/api/auth/social/onetap/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/support/password/route.ts`, `src/app/api/auth/support/2fa/route.ts`, `src/app/api/system/role/route.ts`.

### 2. Evidence Classification
- **Confirmed from source evidence:** Plaintext passwords, PINs, recovery OTP codes, `x-casto-line`/`x-casto-badge` session tokens, and candidate PII were written to `stdout` by committed code.
- **Plausible from source behavior:** Local development and any staging deployment executing commits `10644baf`..`345431e4` emitted those values to `stdout`.
- **Unknown (historical logs inaccessible):** No external hosting/logging manifest (`vercel.json`, `Dockerfile`, CI/CD config, Datadog/CloudWatch config) is present in the repository; actual external log destinations and retention windows are unknown.
- **Not established:** Historical log deletion or absence of credential exposure cannot be claimed from source-code remediation alone.

### 3. Infrastructure-Owner & Incident-Response Recommendations
1. Confirm which environments deployed commits `10644baf`..`345431e4` and identify active log sinks (Vercel, CloudWatch, Datadog, VPS/container logs).
2. Search using safe route markers and time windows only (never secrets), preserve access-audit metadata, deploy sanitized code first, and execute authorized log purge/redaction.
3. Evaluate risk-based session invalidation and password/PIN reset campaigns per the approval matrix in `PREPFORD_N_PHASE_D_HISTORICAL_LOG_INCIDENT_RUNBOOK.md`.

---

## C. HTTPS / TLS MIGRATION (WORKSTREAM B)

Full infrastructure migration instructions are documented in `audit_reports/PREPFORD_N_PHASE_D_TLS_MIGRATION_RUNBOOK.md`.

### 1. Current Transport Configuration & Direct HTTP References
- `.env.local` (git-ignored): `SKEW_LINE_DOTNET_BASE_URL`, `SKEW_LINE_LARAVEL_BASE_URL`, and `SKEW_LINE_FASTAPI_BASE_URL` are configured with `http` scheme locally. Reported legacy `.NET` endpoint is `http://108.61.9.189:8008` (**not approved for production**).
- `src/lib/config/nclexProgramIdentity.ts` (L6): Documentation comment referencing the legacy endpoint (non-runtime).
- `src/app/api/system/backends/route.ts`: Previously returned raw backend URLs publicly; hardened in Phase D to return boolean/protocol compliance metadata only.
- **Certificate Validation Audit:** Full-tree scan across `src/` confirmed **0 occurrences** of `rejectUnauthorized: false` or `NODE_TLS_REJECT_UNAUTHORIZED`.

### 2. Proposed TLS Architecture
- **Recommended (Option A):** Reverse-proxy TLS termination (Nginx or Caddy) on port `443` with a trusted CA certificate for an Infrastructure-Owner-approved FQDN, proxying to `http://127.0.0.1:8008` with external port `8008` firewalled after cutover.
- **Alternative (Option B):** Managed cloud load balancer / proxy TLS termination if the `.NET` host sits in a managed cloud VPC.

### 3. Application Changes Implemented
- Created `src/lib/config/backendTransport.ts` (`validateBackendBaseUrl`, `isApprovedLocalHost`, `getBackendTransportStatus`, `isSafeBackendRedirect`, `isRedirectResponse`).
- Updated `getBackendBaseUrl()` in `src/lib/api/api/api.ts`:
  - Strictly enforces `https:` when `NODE_ENV === "production"` (rejects `http://`, missing/empty values, malformed URLs, embedded credentials, and non-HTTP(S) schemes with zero insecure fallback).
  - Permits `http:` outside production only for approved loopback hosts (`localhost`, `127.0.0.1`, `::1`, `[::1]`) or explicit local development.
- Added `redirect: "manual"` on sensitive auth/system backend fetches so credentials, session tokens, and `x-site-key` are never silently forwarded on 3xx redirects.
- Added `.env.example` documenting `SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>` as a placeholder only.

### 4. Infrastructure Dependencies & Rollback
- **Required from Infrastructure Owner:** Approved FQDN + DNS record, trusted TLS certificate + automated renewal, reverse proxy/LB configuration, firewall restriction of port `8008`, and production env update (`SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>`).
- **Rollback:** Keep port `8008` open only during the staged cutover validation window; never disable TLS validation (`NODE_TLS_REJECT_UNAUTHORIZED=0` prohibited).

---

## D. SESSION SECURITY (WORKSTREAM C)

Full lifecycle analysis and incident-response procedures are documented in `audit_reports/PREPFORD_N_PHASE_D_SESSION_SECURITY_RUNBOOK.md`.

### 1. Authentication Lifecycle & Token Storage
- Login (`POST /api/auth/login`) and One Tap (`POST /api/auth/social/onetap`) obtain `{ castoBadge, castoLine }` from the `.NET` backend and write `skew_blanc_session_badge` and `skew_blanc_session_line` via `writeAuthSessionCookies()` (which clears stale cookies before writing).
- Cookies use `path=/`, 24-hour expiry (`COOKIE_DAYS = 1`), `SameSite=Strict`, and `Secure` in production.
- **Important Architectural Fact:** Because `renderSystemSessionHeaders()` reads these cookies from `document.cookie` to attach `x-casto-line` and `x-casto-badge` headers on `apiFetch()`, they are **not `HttpOnly`**. Migrating them to server-set `HttpOnly` cookies is documented as a future architectural phase so existing authentication is not silently broken.
- Middleware tracking cookie `x-site-session` (`src/middleware.ts`) is `HttpOnly`, `SameSite=Lax`, `Path=/`, and now enforces `secure: process.env.NODE_ENV === "production"`.

### 2. Expiration, Invalidation, CSRF & Revocation
- **Fail-Closed Validation:** `GET /api/auth/session` uses `redirect: "manual"`, maps 3xx/401/403/HTML/empty responses cleanly to `{ logged_in: false }` (HTTP 200), and preserves upstream 5xx errors so backend outages are not masked as logouts.
- **Logout & Revocation:** `POST /api/auth/logout` invokes `.NET` backend endpoints `/api/castoline/auth/logout/sessions/distinct` (single session) and `/api/castoline/auth/logout/sessions/relative` (account-wide sessions), then clears browser cookies (`Secure` flag aligned in Phase D).
- **CSRF Assessment:** Low exposure under current custom-header (`x-casto-line`/`x-casto-badge`) + JSON + `SameSite=Strict` model; explicit CSRF verification must accompany any future `HttpOnly` cookie migration.
- **Clickjacking Hardening (SEC-05):** Added `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy` in `next.config.ts` for `/web/:path*` and `/dashboards/:path*`.
- **Outstanding Backend Dependencies:** Server-side session TTL, sliding expiry policy, and administrative bulk-revocation / signing-key rotation procedures reside in the hosted `.NET` backend and must be confirmed by the Backend Engineering Owner.

---

## E. GIT & RELEASE PREPARATION (WORKSTREAM D)

### 1. Actual Branch, Commit & Remote Comparison
- **Current Branch:** `main` (tracking `upstream/main`)
- **HEAD Commit:** `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Remotes Verified (`git remote -v` & live `git ls-remote`):**
  - `origin`: `https://github.com/de-scientist/PrepFord-N.git` -> `refs/heads/main` = `345431e4d69bee9d1cd06da3bfc0e96b08d25919` (**0 ahead, 0 behind**)
  - `upstream`: `https://github.com/rhenisstate-stack/PrepFord.git` -> `refs/heads/main` = `345431e4d69bee9d1cd06da3bfc0e96b08d25919` (**0 ahead, 0 behind**)
- **Phase C Baseline Ancestor Check:** `git merge-base --is-ancestor 345431e4d69bee9d1cd06da3bfc0e96b08d25919 HEAD` exited `0` (identical to HEAD; zero divergent commits).

### 2. Local Branch Pointer Status
- Created local branch pointer `release/prepford-phase-d-security-hardening` at `345431e` (`git branch release/prepford-phase-d-security-hardening`).
- **Important:** Creating a branch pointer at HEAD does **not** switch away from `main` and does **not** include unstaged or untracked files. Staging, switching, committing, and pushing remain unauthorized until separate approval.

### 3. Complete Release Change Inventory (All Unstaged / Uncommitted)

| Group | Files |
| :--- | :--- |
| **1. Phase C Security Remediation (19 tracked + 1 new)** | `src/lib/auth/catalogueAuthorization.ts` (new), `src/app/api/auth/login/route.ts`, `src/app/api/auth/register/route.ts`, `src/app/api/auth/session/route.ts`, `src/app/api/users/user/route.ts`, `src/app/api/users/seed/route.ts`, `src/app/api/nexus/dominion/subscription/item/route.ts`, `src/app/api/nexus/dominion/subscription/package/route.ts`, `src/app/api/nexus/strata/assessment/{assessment,exam,question,result,section}/route.ts`, `src/app/api/nexus/strata/learning/{concept,course,fact,lesson,program,subject,topic,unit}/route.ts` |
| **2. Phase C Functional Remediation (9 tracked + 1 new)** | `src/lib/utils/exams/examContract.ts` (new), `src/lib/config/nclexProgramIdentity.ts`, `src/app/dashboards/{nclex-rn,nclex-pn}/vista/assessment/exams/distinct/{outline,overview}/page.tsx`, `src/lib/hooks/nexus/strata/assessment/exams/distinct/useDistinctStrataExams.tsx`, `src/lib/hooks/nexus/strata/assessment/learning/exams/{distinct/useDistinctStrataExams,nominal/useNominalStrataExams}.tsx` (plus DEF-01/02/03/04 edits in `subscription/item`, `auth/session`, `assessment/assessment`, `assessment/exam` above) |
| **3. Phase C Regression Tests (1 new)** | `tests/phase-c-remediation.test.ts` |
| **4. Phase D Application Security Changes (13 tracked + 2 new)** | `src/lib/config/backendTransport.ts` (new), `tests/phase-d-security-hardening.test.ts` (new), `src/lib/api/api/api.ts`, `src/app/api/system/backends/route.ts`, `src/app/api/system/role/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/recovery/password/route.ts`, `src/app/api/auth/recovery/social/route.ts`, `src/app/api/auth/social/onetap/route.ts`, `src/app/api/auth/support/password/route.ts`, `src/app/api/auth/support/2fa/route.ts`, `src/middleware.ts`, `next.config.ts`, `src/lib/utils/sessions/generateSystemUserSessionCookies.ts`, `src/lib/utils/sessions/clearSystemUserSessionCookies.ts` (plus Phase D `redirect: "manual"` additions in `auth/login/route.ts` and `auth/register/route.ts`) |
| **5. Phase D Config Template & Reports/Runbooks (9 new)** | `.env.example` (note: check `.gitignore` `.env*` rule before deciding whether to track `.env.example` via `!.env.example`), `audit_reports/PREPFORD_N_PHASE_C_INTEGRATION_AUDIT.md`, `audit_reports/PREPFORD_N_PHASE_C_REMEDIATION_REPORT.md`, `audit_reports/PREPFORD_N_PHASE_C_POST_REMEDIATION_REVIEW.md`, `audit_reports/PREPFORD_N_PHASE_D_OPERATIONAL_SECURITY_REPORT.md`, `audit_reports/PREPFORD_N_PHASE_D_HISTORICAL_LOG_INCIDENT_RUNBOOK.md`, `audit_reports/PREPFORD_N_PHASE_D_TLS_MIGRATION_RUNBOOK.md`, `audit_reports/PREPFORD_N_PHASE_D_SESSION_SECURITY_RUNBOOK.md`, `audit_reports/PREPFORD_N_PHASE_D_PULL_REQUEST_DRAFT.md` |
| **6. Pre-existing Unrelated Changes** | **None.** All working-tree modifications belong strictly to Phase C and Phase D. |

- **Files Excluded from Any Future Release:** `.env.local`, `.next/`, `node_modules/`, `tsconfig.tsbuildinfo` (all properly git-ignored).
- **PR Draft Location:** `audit_reports/PREPFORD_N_PHASE_D_PULL_REQUEST_DRAFT.md`.

---

## F. VERIFICATION EVIDENCE

All verification commands were executed locally against the final Phase C + Phase D working tree:

| Check | Exact Command | Exit Code | Result |
| :--- | :--- | :---: | :--- |
| **Focused Phase C & D Tests** | `npx tsx --test tests/phase-c-remediation.test.ts tests/phase-d-security-hardening.test.ts` | `0` | **18 / 18 passed** (0 failed, 0 skipped) |
| **Full Test Suite** | `npm test` (`npx tsx --test tests/*.test.ts`) | `0` | **42 / 42 passed** (0 failed, 0 skipped, 1.77s) |
| **TypeScript Check** | `npx tsc --noEmit` | `0` | **0 errors** |
| **ESLint Check** | `npm run lint` (`next lint`) | `0` | **`✔ No ESLint warnings or errors`** |
| **Production Build** | `npm run build` (`next build`) | `0` | **Compiled in 3.3min; 431/431 static & dynamic routes generated; Middleware 34.6 kB** |
| **Diff Hygiene** | `git diff --check` | `0` | **Clean** (0 whitespace errors, 0 conflict markers) |
| **Staged Files Check** | `git diff --cached --stat` | `0` | **0 staged files** |

---

## G. OUTSTANDING RISKS

| Risk | Severity | Owner / Type | Description & Mitigation |
| :--- | :---: | :--- | :--- |
| **Plaintext Backend Transport (`http://108.61.9.189:8008`)** | **Critical** | Infrastructure Owner | Hosted `.NET` backend still lacks verified HTTPS termination. Application now blocks plain HTTP in `NODE_ENV=production`; Infrastructure Owner must complete `PREPFORD_N_PHASE_D_TLS_MIGRATION_RUNBOOK.md` before release. |
| **Historical External Log Retention** | **High** | Infrastructure / Security Owner | Pre-remediation auth payloads and session tokens were logged to stdout in committed code (`10644baf`..`345431e4`). External sinks must be inspected and purged per `PREPFORD_N_PHASE_D_HISTORICAL_LOG_INCIDENT_RUNBOOK.md`. |
| **Pre-Remediation Active Sessions** | **High** | Backend / Security Owner | Sessions issued before sanitized logging deployment could remain valid until TTL expiry. Execute authorized revocation per `PREPFORD_N_PHASE_D_SESSION_SECURITY_RUNBOOK.md`. |
| **JavaScript-Readable Session Cookies (Non-`HttpOnly`)** | **Medium** | Application Architecture (Future Phase) | `skew_blanc_session_line` and `skew_blanc_session_badge` are read via `document.cookie` to populate `x-casto-line`/`x-casto-badge` headers. Mitigated by `SameSite=Strict`, `Secure`, and clickjacking headers; plan dedicated server-cookie migration phase. |
| **`.env.example` Ignored by `.gitignore`** | **Low** | Release Governance | `.gitignore` matches `.env*`, so `.env.example` is currently ignored by Git. If desired in version control, add `!.env.example` to `.gitignore` during authorized PR staging. |
| **Uncommitted Working Tree** | **Informational** | Change Control | All Phase C and Phase D changes remain unstaged/uncommitted awaiting human review and explicit commit/PR authorization. |

---

## H. RELEASE-READINESS VERDICT

### Selected Verdict:
**2. CONDITIONALLY READY**

### Justification:
All locally implementable application security hardening, regression testing (`42/42` passing), static analysis (`tsc`, `eslint`), and production build verification (`431/431` routes) passed cleanly with zero regressions. However, a clean local build does **not** establish production security while the hosted `.NET` backend remains on plaintext HTTP and historical external log sinks remain uninspected. Release approval is therefore conditional on completing the separately authorized infrastructure, operational incident-response, and Git change-control prerequisites listed in Section I.

---

## I. REQUIRED APPROVALS

Every action below requires separate, explicit human authorization before execution:

1. **External log inspection & audit-log review** — Security Lead + Infrastructure Owner.
2. **External log purge or redaction** — Infrastructure Owner + Security Lead (+ Legal if preservation hold applies).
3. **Candidate password / PIN reset campaign** — Security Lead + Product Owner + Operations Lead.
4. **Server-side session revocation / signing-key rotation** — Backend Engineering Owner + Security Lead.
5. **Backend TLS / HTTPS proxy or load-balancer configuration** — Infrastructure Owner.
6. **DNS record creation and firewall port `8008` restriction** — Infrastructure Owner.
7. **Production environment variable update (`SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>`)** — Infrastructure / Release Owner.
8. **Git staging, commit, and push to `release/prepford-phase-d-security-hardening`** — Repository / Release Owner.
9. **Pull request creation and peer review approval** — Engineering Lead + Security Reviewer.
10. **Production deployment** — Release Manager + Executive / Operations Approver.

---

## J. FINAL CHANGE-CONTROL DECLARATION

Verified at the completion of Phase D:

- **No production deployment was performed.**
- **No staging deployment was performed.**
- **No production database was modified.**
- **No live DNS changes were made.**
- **No live TLS configuration was changed.**
- **No external logs were purged.**
- **No candidate passwords or PINs were reset.**
- **No active sessions were mass-revoked.**
- **No live tokens or signing keys were rotated.**
- **No production payment or subscription transactions occurred.**
- **No Git commits were created.**
- **No Git pushes were executed.**
- **No existing user work was discarded.**
