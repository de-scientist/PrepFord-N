# PREPFORD-N — PHASE I CORRECTION: APPLICATION INTEGRATION READINESS

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Review Date (UTC):** `2026-12-02`
- **Target Canonical Backend URL:** `https://explicitbackend.com`
- **Change-Control Notice:** Strictly read-only inspection. Neither `.env.local` nor any application source file was modified.

---

## 1. Application-to-Backend Configuration Audit (Direct Code & Safe Metadata Inspection)

| # | Integration Readiness Criterion | Finding | Classification | Direct Evidence |
|---|---|---|---|---|
| 1 | Current `.env.local` backend URL | **Still points to legacy plaintext HTTP IP** (`http://108.61.9.189:8008`) | `Direct Observation` *(Action Required in Production Config)* | Safe `.env.local` metadata inspection confirmed `SKEW_LINE_ACTIVE_BACKEND=dotnet` and `SKEW_LINE_DOTNET_BASE_URL=http://108.61.9.189:8008`. Left unmodified per read-only scope. |
| 2 | Production transport guard (`NODE_ENV=production`) | **Strictly requires HTTPS** | `Direct Observation` + `Inherited Evidence` | `src/lib/config/backendTransport.ts` (`validateBackendBaseUrl`) rejects plaintext `http:`, malformed URLs, embedded credentials, and missing URLs when `isProduction === true`. Verified by `npm test` (`HTTPS-01`..`HTTPS-04`, `HTTPS-07`). |
| 3 | Compatibility with `https://explicitbackend.com` | **Ready (Code Compatible)** | `Direct Observation` | `validateBackendBaseUrl("https://explicitbackend.com", { isProduction: true })` normalizes and accepts the HTTPS origin; `getBackendTransportStatus("https://explicitbackend.com")` evaluates `productionCompliant: true`. |
| 4 | Legacy HTTP fallback check | **Zero fallback exists** | `Direct Observation` + `Inherited Evidence` | Repository-wide scan of `src/` confirmed zero executable references to `108.61.9.189` or `:8008` (only a documentation comment in `src/lib/config/nclexProgramIdentity.ts`). `getBackendBaseUrl()` in `src/lib/api/api/api.ts` throws on missing/HTTP URLs in production. |
| 5 | Server-side tenant header preservation | **Intact (Server-Only)** | `Direct Observation` | `src/lib/config/siteHeaders.ts` (`import "server-only"`) injects `x-site-key`, `x-site-domain`, `x-site-name`, `x-site-request-id`, `x-site-session-id`, and request context headers on server-side BFF calls. |
| 6 | Server-side auth & session handling | **Intact (with one read-only BFF GET observation)** | `Direct Observation` | `src/app/api/auth/login/route.ts`, `src/app/api/auth/session/route.ts`, `src/lib/auth/learnerAuthorization.ts`, and `src/app/api/nexus/strata/assessment/result/route.ts` use `redirect: "manual"`, server-side `getSiteHeaders()`, and fail-closed session checks (`verifyLearnerSession`). **Security Observation:** `src/app/api/nexus/dominion/subscription/package/route.ts` enforces session headers on `POST` and admin auth on `PUT`/`DELETE`, but its `GET` handler currently forwards without calling `verifyLearnerSession(req)` — see Section 3. |
| 7 | Public client-side exposure of backend URL | **Not exposed** | `Direct Observation` | `next.config.ts` exposes only `SKEW_LINE_ACTIVE_BACKEND` (never `SKEW_LINE_DOTNET_BASE_URL`); `.env.local` contains zero `NEXT_PUBLIC_*` backend URLs; `src/app/api/system/backends/route.ts` returns only non-sensitive `BackendTransportStatus` booleans; `apiFetch()` in `src/lib/api/api/api.ts` blocks direct `http://`/`https://` browser calls. |

---

## 2. Four-Tier Verification Outcome Separation

| Tier | Outcome | Status | Evidence Summary |
|---|---|---|---|
| **Tier 1** | Hosted backend HTTPS availability | **VERIFIED** | `https://explicitbackend.com/health` returned `200 OK` (`"healthy"`) over strict `TLSv1.3` with valid Let's Encrypt certificate (`82` days remaining). |
| **Tier 2** | Application production configuration readiness | **PARTIALLY VERIFIED** | Application code is verified ready for `https://explicitbackend.com` with zero HTTP fallback; however, `.env.local` still references `http://108.61.9.189:8008` and the production deployment environment variable set has not been supplied or verified. |
| **Tier 3** | Successful application-to-backend integration | **PARTIALLY VERIFIED** | Direct read-only HTTPS contract probes confirmed backend health, tenant headers, RN/PN programs, RN/PN exam libraries, and RN/PN subscription tiers on `https://explicitbackend.com`. End-to-end Next.js BFF runtime execution against `https://explicitbackend.com` in `NODE_ENV=production` has not yet been run because `.env.local` was kept untouched. |
| **Tier 4** | Successful authenticated learner workflows | **BLOCKED BY CREDENTIALS** | No approved non-production RN, PN, subscribed, unsubscribed, or Learner A/B accounts were supplied; authenticated login, dashboard, exam launch, subscription gating, and live isolation remain unexecuted. |

---

## 3. Read-Only Security & Integration Observations Requiring Follow-Up

1. **Production Environment Cutover Required (Application/Release Team — Outside Read-Only Phase):**
   - Production deployment configuration must set `SKEW_LINE_DOTNET_BASE_URL=https://explicitbackend.com` (and `SKEW_LINE_APP_DEBUG=false`, production `SKEW_LINE_NCLEX_RN_URL` / `SKEW_LINE_NCLEX_PN_URL` instead of `http://localhost:3070`).
2. **Unauthenticated `GET` Surface on Subscription Packages (`src/app/api/nexus/dominion/subscription/package/route.ts`):**
   - Direct remote contract verification revealed that the hosted backend endpoint `GET /api/castoline/nexus/subscription/packages/list/absolute?fetchtype=absolute` returns learner subscription package records when called with tenant headers alone (without `x-casto-line`/`x-casto-badge`).
   - Because `src/app/api/nexus/dominion/subscription/package/route.ts` `GET` does not currently invoke `verifyLearnerSession(req)` or filter by authenticated learner ownership, this route represents a **security hardening item** that must be reviewed by the Security Lead, Backend Owner, and Application Team before production release (no code was modified in this read-only phase; zero learner PII was recorded).
3. **Non-`HttpOnly` Session Cookie Architecture (`skew_blanc_session_line`, `skew_blanc_session_badge`):**
   - Preserved untouched per change-control rules. Formal Security Lead risk disposition remains `MISSING` (`G-08` / `G-12`).
