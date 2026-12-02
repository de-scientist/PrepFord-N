# PREPFORD-N — PHASE K: CONNECTIVITY & CONFIGURATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Canonical Hosted Backend:** `https://explicitbackend.com`
- **Verification Date (UTC):** `2026-12-02`
- **Secret Hygiene:** Zero `.env.local` contents, API keys, or credentials are printed in this report.

---

## 1. Environment Configuration Reconciliation

- **Authoritative Backend Base URL Variable:** `SKEW_LINE_DOTNET_BASE_URL` (selected when `SKEW_LINE_ACTIVE_BACKEND=dotnet` in `src/lib/api/api/api.ts`).
- **Baseline Drift Detected:** Local `.env.local` still pointed `SKEW_LINE_DOTNET_BASE_URL` to the legacy HTTP IP address instead of the canonical HTTPS hostname.
- **Remediation Applied:** Updated **only** `SKEW_LINE_DOTNET_BASE_URL` in `.env.local` to `https://explicitbackend.com`. Every other environment variable and secret was preserved untouched.
- **Production Deployment Requirement:** Updating local `.env.local` does **not** alter hosted production deployment configuration. Deployment platforms (e.g., Vercel / container runtime) must independently set:
  ```
  SKEW_LINE_ACTIVE_BACKEND=dotnet
  SKEW_LINE_DOTNET_BASE_URL=https://explicitbackend.com
  ```
  `validateBackendBaseUrl()` in `src/lib/config/backendTransport.ts` enforces strict HTTPS in production (`NODE_ENV=production`) with zero insecure HTTP fallback.

---

## 2. Live HTTPS Connectivity Verification

Executed against `https://explicitbackend.com` using strict TLS and server-side tenant headers (`x-site-key`, `x-site-domain`, `x-site-name` via `siteHeaders.ts` contract):

| Check | Endpoint | Observed Result | Latency | Status |
|---|---|---|---|---|
| **Transport Validation** | `getBackendTransportStatus()` / `validateBackendBaseUrl(..., { isProduction: true })` | `protocol: "https:"`, `isHttps: true`, `productionCompliant: true` | N/A | **PASS** |
| **Backend Health** | `GET /health` | `HTTP 200 OK`, `application/json`, `"healthy"` | `1197 ms` | **PASS** |
| **Tenant Enforcement (No Headers)** | `GET /api/castoline/strata/learning/programs/list/absolute?fetchtype=absolute` | `HTTP 400 Bad Request` (`"Missing site headers"`) | `809 ms` | **PASS** |
| **Programs Catalogue (With Tenant)** | `GET /api/castoline/strata/learning/programs/list/absolute?fetchtype=absolute` | `HTTP 200 OK`, `success: true`, `7` records (filtered to RN & PN by BFF) | `279 ms` | **PASS** |
| **RN Subscription Items** | `GET /api/castoline/nexus/subscription/items/list/distinct?fetchtype=distinct&parentTableName=program&parentName=NCLEX_RN` | `HTTP 200 OK`, `success: true`, `3` RN plans | `815 ms` | **PASS** |
| **PN Subscription Items** | `GET /api/castoline/nexus/subscription/items/list/distinct?fetchtype=distinct&parentTableName=program&parentName=NCLEX_PN` | `HTTP 200 OK`, `success: true`, `3` PN plans | `271 ms` | **PASS** |
| **RN Exam Library** | `GET /api/castoline/strata/assessment/exams/list/distinct?fetchtype=distinct&identifier=1068be22-8f41-444e-b794-d504752a1018` | `HTTP 200 OK`, `success: true`, `20` RN exams | `268 ms` | **PASS** |
| **PN Exam Library** | `GET /api/castoline/strata/assessment/exams/list/distinct?fetchtype=distinct&identifier=c517e71d-f2d6-43ad-b495-9449aa2ed163` | `HTTP 200 OK`, `success: true`, `20` PN exams | `278 ms` | **PASS** |

---

## 3. Shared API Client & Error Normalization Enhancements (`src/lib/api/api/api.ts`)

Preserving the `Frontend -> Next.js BFF (/api/*) -> Hosted ASP.NET Core` architecture, `src/lib/api/api/api.ts` was enhanced with:
- **`ApiError` class** (extends `Error`, backward-compatible) carrying `status`, `code`, `retryable`, and optional `fieldErrors`.
- **`normalizeApiError()`** mapping `400`, `401`, `402`, `403`, `404`, `408`, `409`, `422`, `429`, `500`, `502`, `503`, `504`, network errors, and invalid JSON into safe, human-readable learner messages.
- **Stack-trace & HTML sanitization** ensuring raw ASP.NET exceptions (`System.*Exception`, `SqlException`, `Npgsql`, HTML error pages) never reach learners.
- **Request timeout enforcement** via `AbortController` (default `25000ms`), with zero automatic retries on non-idempotent requests.
- **Logging hygiene** removing raw error response payload logging from `apiFetch`.
