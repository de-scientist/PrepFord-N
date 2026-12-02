# PREPFORD-N — PHASE J: PRODUCTION HTTPS CONFIGURATION HANDOFF

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Canonical Hosted Backend URL:** `https://explicitbackend.com`
- **Handoff Date (UTC):** `2026-12-02`
- **Target Owner:** Authorized Deployment / Production Configuration Owner + Infrastructure Owner
- **Change-Control Attestation:** `.env.local` and production infrastructure were **NOT** modified in Phase J.

---

## 1. Application Transport Guard Verification (Directly Verified)

| # | Transport Security Control | Verification Result | Direct Code & Test Evidence |
|---|---|---|---|
| 1 | `https://explicitbackend.com` accepted in production | **VERIFIED** | `validateBackendBaseUrl("https://explicitbackend.com", { isProduction: true })` returns `"https://explicitbackend.com"`; `getBackendTransportStatus(...)` returns `productionCompliant: true`. Covered by `tests/phase-j-read-endpoint-security.test.ts` (`HTTPS-J-01`) and `tests/phase-d-security-hardening.test.ts` (`HTTPS-02`). |
| 2 | Production rejects plaintext HTTP | **VERIFIED** | `validateBackendBaseUrl("http://explicitbackend.com", { isProduction: true })` and `validateBackendBaseUrl("http://108.61.9.189:8008", { isProduction: true })` throw `"Insecure HTTP backend base URL is prohibited in production..."` (`HTTPS-01`, `HTTPS-J-01`). |
| 3 | No insecure fallback exists | **VERIFIED** | `getBackendBaseUrl()` in `src/lib/api/api/api.ts` calls `validateBackendBaseUrl(rawUrl, { isProduction: true })` in production and throws if `SKEW_LINE_DOTNET_BASE_URL` is missing, malformed, or HTTP. Zero executable references to `108.61.9.189` or `:8008` exist in `src/`. |
| 4 | Backend URLs not exposed to public client config | **VERIFIED** | `next.config.ts` does not expose `SKEW_LINE_DOTNET_BASE_URL`; `src/app/api/system/backends/route.ts` returns only non-sensitive `BackendTransportStatus` booleans (`HTTPS-07`); `apiFetch()` blocks direct `http://`/`https://` browser calls. |
| 5 | Tenant headers remain server-side | **VERIFIED** | `src/lib/config/siteHeaders.ts` (`import "server-only"`) injects `x-site-key`, `x-site-domain`, `x-site-name`, and request metadata exclusively inside Next.js server routes (`Decision A`). |
| 6 | Auth and session behavior intact | **VERIFIED** | `src/app/api/auth/session/route.ts`, `src/lib/auth/learnerAuthorization.ts`, and all Phase J hardened BFF routes enforce `redirect: "manual"`, fail-closed session checks, and server-side tenant headers. |

---

## 2. Production Environment Cutover Instructions (For Authorized Configuration Owner)

Apply the following server-side environment variables in the production deployment secret/config store (do **not** prefix backend URLs or site keys with `NEXT_PUBLIC_`):

```env
NODE_ENV=production
SKEW_LINE_ACTIVE_BACKEND=dotnet
SKEW_LINE_DOTNET_BASE_URL=https://explicitbackend.com
SKEW_LINE_APP_DEBUG=false
```

Additional production checklist items for the deployment owner:
1. Ensure `SKEW_LINE_APP_KEY` and `SKEW_LINE_APP_DOMAIN` are set via the production secret manager (never committed to git).
2. Replace local development URLs (`http://localhost:3070`) in `SKEW_LINE_NCLEX_RN_URL` and `SKEW_LINE_NCLEX_PN_URL` with the canonical production HTTPS frontend origin.
3. Confirm with the **Infrastructure Owner** that legacy plaintext `http://108.61.9.189:8008` is firewall-restricted/disabled from public access (`G-01`) and evaluate adding `Strict-Transport-Security` (HSTS) on Caddy for `https://explicitbackend.com` (`G-08`).

---

## 3. Post-Cutover Verification Steps Required

Production integration is **NOT** complete merely because `https://explicitbackend.com` is reachable. After applying the production environment configuration, the deployment owner and QA team must verify:

1. **Transport Readiness Check:** `GET /api/system/backends` returns `active: "dotnet"` and `backends.dotnet.productionCompliant: true` (`isHttps: true`, `configured: true`) with zero URLs/IPs exposed.
2. **Public Catalogue Smoke Check:** `GET /api/nexus/strata/learning/program?fetchtype=absolute` and `GET /api/nexus/dominion/subscription/item?fetchtype=distinct&parentTableName=program&parentName=NCLEX_RN` return `HTTP 200` over HTTPS with NCLEX-only data.
3. **Unauthenticated Fail-Closed Check:** `GET /api/nexus/dominion/subscription/package?fetchtype=absolute` and `GET /api/nexus/strata/assessment/result?fetchtype=absolute` return `HTTP 401` without learner session credentials.
4. **Authenticated End-to-End QA (`G-03`–`G-07`):** With approved non-production RN, PN, subscribed, unsubscribed, and Learner A/B accounts, execute live login, dashboard load, exam launch, `402`/`403` entitlement gating, and cross-learner/cross-pathway isolation checks against `https://explicitbackend.com`.
