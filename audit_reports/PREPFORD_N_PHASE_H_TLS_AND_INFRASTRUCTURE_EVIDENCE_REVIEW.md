# PREPFORD-N — PHASE H TLS AND INFRASTRUCTURE EVIDENCE REVIEW

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Review Date (UTC):** `2026-12-02`
- **Gate:** `G-01` — Production HTTPS/TLS Migration
- **Responsible Owner:** Infrastructure Owner
- **Gate Status:** **OPEN** *(Mandatory Production Release Blocker)*

---

## 1. Gate `G-01` Governance Record

| Field | Value |
|---|---|
| **Gate ID** | `G-01` |
| **Acceptance Criteria** | Approved HTTPS hostname provisioned with trusted CA-issued certificate; strict TLS 1.2/1.3 handshake with SNI passes; HTTPS `/health` and required `.NET` contracts succeed; legacy plaintext port `8008` restricted; production env uses HTTPS hostname; app rejects HTTP with zero fallback and blocks unsafe credential-forwarding redirects. |
| **Evidence Source** | Local `.env.local` (read-only metadata check), `src/lib/config/backendTransport.ts`, `tests/phase-d-security-hardening.test.ts` (`HTTPS-01`..`HTTPS-07`), `.tmp-qa/browser-qa-results.json`, Phase G report (`PREPFORD_N_PHASE_G_HTTPS_TLS_VERIFICATION_REPORT.md`), and Phase H read-only network/TLS probes. |
| **Evidence Timestamp (UTC)** | `2026-12-02T09:15:00Z` (Phase H re-verification) |
| **Verification Method** | Read-only configuration inspection (zero secrets disclosed), automated unit tests (`npm test`), and read-only Node.js `http.get` / `tls.connect({ rejectUnauthorized: true })` probes. |
| **Evidence Classification** | **PARTIALLY VERIFIED** *(Application transport guards: `VERIFIED`; Infrastructure HTTPS hostname, certificate, HTTPS health, port `8008` restriction, and prod env config: `MISSING`)* |
| **Responsible Owner** | Infrastructure Owner |
| **Remaining Work** | Provision DNS & trusted CA TLS certificate on port `443`, verify HTTPS `/health` and API contracts, restrict port `8008`, supply approved HTTPS hostname for production/QA cutover, and re-run post-TLS verification. |
| **Final Status** | **OPEN** |

---

## 2. Criterion-by-Criterion Evidence Review

No new TLS certificates, approved HTTPS hostnames, firewall screenshots, or production environment confirmations were supplied by the Infrastructure Owner during Phase H. No infrastructure changes were performed.

| # | Required Evidence Item | Classification | Phase H Verification Result |
|---|---|---|---|
| 1 | Approved production backend hostname | **MISSING** | Neither `.env.local` nor shell environment (`SHELL_DOTNET_URL_SET=False`) contains an approved HTTPS hostname. `.env.example` contains placeholder `https://<approved-backend-hostname>` only. |
| 2 | Trusted CA-issued TLS certificate provisioning | **MISSING** | No certificate provisioning evidence supplied by Infrastructure Owner. |
| 3 | Certificate subject, issuer, validity period, SAN coverage | **MISSING** | Unavailable without an approved SNI hostname and provisioned certificate. |
| 4 | Strict TLS handshake against approved hostname with valid SNI | **MISSING** *(Raw IPv4 probe: `FAILED` — non-definitive)* | Re-tested read-only `tls.connect({ host: '108.61.9.189', port: 443, rejectUnauthorized: true })` at `2026-12-02T09:15Z`: returned `ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR`. Per Phase H governance rules, raw-IP TLS failure is **not** treated as definitive proof against a hostname-based certificate, because no approved SNI hostname has been supplied. |
| 5 | Successful HTTPS health check | **MISSING** | Cannot execute without approved HTTPS hostname. Meanwhile, legacy plaintext `GET http://108.61.9.189:8008/health` was re-verified at `2026-12-02T09:15Z` and returned **`HTTP 200` (`"healthy"`)**. |
| 6 | Required backend API contracts over HTTPS | **MISSING** | Blocked until an approved HTTPS backend origin is live. |
| 7 | Port `8008` no longer publicly accessible (or approved network restriction) | **FAILED** | Legacy plaintext port `8008` on `108.61.9.189` remains publicly reachable (`HTTP 200` on `/health`), and no approved compensating network-restriction waiver exists. |
| 8 | Production environment configuration uses approved HTTPS hostname | **MISSING** | Local `.env.local` still references `SKEW_LINE_DOTNET_BASE_URL=http://108.61.9.189:8008`. No production environment deployment manifest or secret-store attestation was supplied. |
| 9 | Application rejects HTTP and does not silently fall back | **VERIFIED** | Fresh `npm test` (`HTTPS-01`..`HTTPS-05`, `HTTPS-07`) passed (`64/64`, exit `0`). Direct inspection of `src/lib/config/backendTransport.ts` confirmed `validateBackendBaseUrl()` throws on plain HTTP or missing config when `NODE_ENV === "production"`, with zero hardcoded fallback and zero `rejectUnauthorized: false` / `NODE_TLS_REJECT_UNAUTHORIZED=0` bypasses in `src/`. Phase G live `next start` browser run confirmed `177` plain-HTTP production requests were actively blocked (`phaseDHttpsGuard500=177`). |
| 10 | Redirects cannot forward sensitive headers/credentials to untrusted destinations | **VERIFIED** | `isSafeBackendRedirect()` in `src/lib/config/backendTransport.ts` rejects cross-origin redirects and HTTPS-to-HTTP downgrades. Automated tests `HTTPS-06` and `SESS-01` passed, confirming sensitive auth/session/DIY BFF routes enforce `redirect: "manual"` and fail closed without forwarding `x-site-key`, `x-casto-line`, or `x-casto-badge`. |

---

## 3. Security Boundary Preservation Confirmation

- Certificate verification was **not** disabled (`rejectUnauthorized: true` enforced in all probes).
- `NODE_TLS_REJECT_UNAUTHORIZED=0` was **not** used.
- Self-signed certificates were **not** accepted as a workaround.
- The production transport guard in `src/lib/config/backendTransport.ts` was **not** weakened or modified.
- `.env.local` was **not** modified.

---

## 4. Remaining Infrastructure Actions to Close `G-01`

1. **Infrastructure Owner** executes `audit_reports/PREPFORD_N_PHASE_D_TLS_MIGRATION_RUNBOOK.md` (Option A: Nginx/Caddy TLS terminator on `443/tcp` with automated Let's Encrypt/CA renewal, or Option B: Managed Cloud LB/Proxy).
2. **Infrastructure Owner** supplies the approved HTTPS hostname and certificate/firewall evidence per `INFRA-REQ-01`.
3. **Infrastructure Owner** restricts external access to TCP `8008` (loopback bind `127.0.0.1:8008` or firewall deny) once HTTPS cutover is verified.
4. **Release Engineering / Security Reviewer** performs independent read-only TLS handshake, HTTPS `/health`, `/api/system/backends` (`productionCompliant: true`), and post-TLS `G-08` security revalidation against the approved hostname.
