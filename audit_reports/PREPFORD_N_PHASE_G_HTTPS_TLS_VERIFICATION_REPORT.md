# PREPFORD-N — PHASE G HTTPS/TLS VERIFICATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Verification Timestamp (UTC):** `2026-12-02T08:29:42Z` (Browser & BFF runtime check: `2026-12-02T09:05:09Z`)
- **Gate:** `G-01` — Hosted `.NET` HTTPS/TLS Migration
- **Owner:** Infrastructure Owner
- **Status:** **OPEN (Production Release Blocker)**

---

## 1. Approved Backend Origin Status

| Field | Verified Value / Evidence |
|---|---|
| **Approved Production HTTPS Hostname** | **NOT SUPPLIED** — No approved HTTPS FQDN has been provided by the Infrastructure Owner or configured in `.env.local` or shell environment. |
| **Current Local `.env.local` Value** | `SKEW_LINE_DOTNET_BASE_URL=http://108.61.9.189:8008` (legacy plaintext HTTP on raw IPv4; **not approved for production**). |
| **Template Configuration (`.env.example`)** | `SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>` (placeholder only; no hardcoded hostname). |
| **Active Backend Selector** | `SKEW_LINE_ACTIVE_BACKEND=dotnet` |

---

## 2. Read-Only TLS & Network Verification Evidence

All checks were executed using read-only methods with strict TLS certificate validation enabled (`rejectUnauthorized: true`). No certificates, DNS records, reverse proxies, firewalls, or server configurations were modified.

| Verification Requirement | Result | Exact Evidence |
|---|---|---|
| **1. Approved hostname DNS resolution** | **OPEN / NOT CONFIGURED** | No approved HTTPS hostname was supplied to resolve. |
| **2. HTTPS connectivity & strict TLS negotiation** | **FAIL (Raw IPv4)** | TCP `108.61.9.189:443` accepted a socket connection, but strict TLS handshake (`tls.connect({ host: '108.61.9.189', port: 443, rejectUnauthorized: true })`) failed with `ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR` (`SSL alert number 80`). |
| **3. Certificate issuer** | **UNAVAILABLE** | No valid certificate was presented during strict TLS handshake without an approved SNI hostname. |
| **4. Certificate subject / SAN match** | **UNAVAILABLE** | No approved hostname or trusted certificate chain verified. |
| **5. Certificate validity dates** | **UNAVAILABLE** | No valid certificate chain obtained. |
| **6. Certificate validation not bypassed** | **VERIFIED (PASS)** | Automated test `HTTPS-05` confirmed zero `rejectUnauthorized: false` or `NODE_TLS_REJECT_UNAUTHORIZED=0` bypasses in `src/`. |
| **7. Legacy HTTP health endpoint** | **STILL EXPOSED (PLAINTEXT)** | `GET http://108.61.9.189:8008/health` returned `HTTP 200` with body `"healthy"`. Direct plaintext HTTP port `8008` remains reachable. |
| **8. Production config references HTTPS** | **OPEN** | Local `.env.local` still references `http://108.61.9.189:8008`; no production HTTPS origin is configured. |
| **9. Production transport guard rejects plain HTTP** | **VERIFIED (PASS)** | Live `next start` (`NODE_ENV=production`) actively rejected `177` backend requests during Playwright QA with HTTP `500` (`Insecure HTTP backend base URL is prohibited in production. Configure SKEW_LINE_DOTNET_BASE_URL with a verified HTTPS endpoint.`). Unit tests `HTTPS-01` through `HTTPS-04` passed. |
| **10. No insecure fallback** | **VERIFIED (PASS)** | `validateBackendBaseUrl()` in `src/lib/config/backendTransport.ts` throws on missing/HTTP production config and provides zero hardcoded HTTP fallback. |
| **11. Redirect & sensitive-header protection** | **VERIFIED (PASS)** | Unauthenticated read-only probes to `/api/castoline/strata/...` on the `.NET` backend returned `HTTP 302` redirects; PrepFord-N auth/session/DIY BFF routes enforce `redirect: "manual"` and fail closed without forwarding `x-site-key`, `x-casto-line`, or `x-casto-badge` across redirects (`HTTPS-06`, `SESS-01` passed). |
| **12. Backend IP / internal config not exposed** | **VERIFIED (PASS)** | Live `GET http://127.0.0.1:3099/api/system/backends` returned `{"active":"dotnet","backends":{"fastapi":{"configured":true,"protocol":"http:","isHttps":false,"isLocalHost":true,"productionCompliant":false},"laravel":{"configured":true,"protocol":"http:","isHttps":false,"isLocalHost":true,"productionCompliant":false},"dotnet":{"configured":true,"protocol":"http:","isHttps":false,"isLocalHost":false,"productionCompliant":false}}}` — zero raw URLs, IP addresses, or secrets disclosed. |

---

## 3. Outstanding Infrastructure Findings & Required Actions

1. **Provision Approved HTTPS Hostname & Trusted TLS Certificate:** Infrastructure Owner must provision DNS, trusted CA certificate (TLS 1.2/1.3), and TLS termination on port `443` per `audit_reports/PREPFORD_N_PHASE_D_TLS_MIGRATION_RUNBOOK.md`.
2. **Restrict Legacy Plaintext Port `8008`:** After HTTPS cutover is verified, restrict external access to TCP `8008` via firewall/loopback binding.
3. **Supply Approved HTTPS Origin for Production & QA Cutover:** Configure `SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>` in the deployment environment (never committed to Git).
4. **Re-run Post-Infrastructure Verification:** Once live, repeat Workstream A (DNS, TLS cert issuer/SAN/validity, `https://<approved-backend-hostname>/health`, `GET /api/system/backends` reporting `productionCompliant: true`) and Workstream G security revalidation.

---

## 4. Gate Decision

- **Gate `G-01` Classification:** **OPEN**
- **Release Impact:** **Blocks production release approval.** The production HTTPS guard was intentionally preserved and not weakened.
