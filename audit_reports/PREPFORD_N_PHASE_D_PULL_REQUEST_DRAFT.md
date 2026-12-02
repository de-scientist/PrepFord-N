# PULL REQUEST DRAFT — PREPFORD-N PHASE C & PHASE D SECURITY HARDENING

> [!IMPORTANT]
> **DRAFT ONLY:** No branch has been pushed, no commit has been created, and no pull request has been opened. Separate explicit human authorization is required before staging, committing, pushing, or opening a PR.

- **Proposed Head Branch:** `release/prepford-phase-d-security-hardening` (local pointer created at `345431e4d69bee9d1cd06da3bfc0e96b08d25919`; uncommitted working tree changes must be reviewed, staged, and committed only after separate authorization)
- **Target Base Branch:** `main`
- **Baseline Commit:** `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Supported Examination Scope:** Strictly `NCLEX-RN` and `NCLEX-PN`

---

## 1. Purpose

Consolidate the verified Phase C integration security & defect remediations together with Phase D operational security hardening, backend HTTPS/TLS enforcement, session redirect/logging hygiene, and release-governance documentation to prepare PrepFord-N for controlled release approval.

---

## 2. Security Findings & Defects Addressed

### Phase C Remediation (Verified in Independent Review)
- **SEC-01 (Critical):** Removed plaintext credential/PIN request-body logging in `login`, `register`, `users/user`, and `users/seed`.
- **SEC-02 (High):** Replaced raw `x-casto-line` / `x-casto-badge` session token logging with boolean presence flags in `session` and `users/user`.
- **SEC-03 (High):** Added centralized fail-closed administrator authorization guard (`src/lib/auth/catalogueAuthorization.ts`) across all 15 catalogue BFF mutation routes (`POST`/`PUT`/`DELETE`), preserving authenticated learner checkout on `POST /api/nexus/dominion/subscription/package`.
- **DEF-01 (High):** Enforced default `parentTableName=program` with strict allowlist validation in `/api/nexus/dominion/subscription/item`.
- **DEF-02 (High):** Enforced `redirect: "manual"` and HTML/empty-body detection in `/api/auth/session`, returning `{ logged_in: false }` (HTTP 200) for unauthenticated/expired sessions while preserving upstream 5xx errors.
- **DEF-03 (Medium):** Enforced NCLEX assessment allowlist filtering (`ALLOWED_ASSESSMENT_GUIDS` / `ALLOWED_ASSESSMENT_IDS`) in `/api/nexus/strata/assessment/assessment`.
- **DEF-04 (Medium):** Normalized exam `title`/`name` schema parity (`src/lib/utils/exams/examContract.ts`) across exam BFF route, hooks, and RN/PN dashboard overview/outline pages.

### Phase D Operational Security Hardening
- **Backend HTTPS Enforcement:** Created `src/lib/config/backendTransport.ts` and updated `getBackendBaseUrl()` in `src/lib/api/api/api.ts` to strictly require HTTPS in production (`NODE_ENV=production`), reject plain HTTP and missing/malformed URLs with zero insecure fallback, and allow local HTTP only for approved loopback hosts (`localhost`, `127.0.0.1`, `::1`) or explicit local development.
- **Backend Origin Non-Disclosure:** Hardened `GET /api/system/backends` to return non-sensitive transport compliance metadata (`configured`, `protocol`, `isHttps`, `productionCompliant`) instead of raw backend URLs/IPs.
- **Additional Auth/System Log Sanitization:** Eliminated remaining credential, recovery-code, and session-token logging in `auth/recovery/password`, `auth/recovery/social`, `auth/social/onetap`, `auth/logout`, `auth/support/password`, `auth/support/2fa`, and `system/role`.
- **Redirect & Header Forwarding Protection:** Added `redirect: "manual"` across `login`, `register`, `logout`, `recovery/password`, `recovery/social`, `social/onetap`, `support/password`, `support/2fa`, and `system/role` so credentials, session tokens, and `x-site-key` are never silently forwarded to untrusted redirect targets.
- **Cookie & Clickjacking Hardening:** Added `secure: process.env.NODE_ENV === "production"` to `x-site-session` in `src/middleware.ts`, aligned `Secure` deletion flags in session cookie utilities, and added `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy` headers in `next.config.ts` for `/web/:path*` and `/dashboards/:path*`.
- **Configuration & Operational Runbooks:** Added `.env.example` (placeholders only) and complete Phase D runbooks in `audit_reports/`.

---

## 3. Regression Tests Included

- `tests/phase-c-remediation.test.ts`: 7 behavioral regression suites covering SEC-01..SEC-03 and DEF-01..DEF-04.
- `tests/phase-d-security-hardening.test.ts`: 11 behavioral and static regression suites covering production HTTPS enforcement, local-host HTTP exceptions, zero TLS certificate-validation bypasses, redirect safety, `/api/system/backends` non-disclosure, auth/recovery/onetap/role log hygiene, expired-session fail-closed vs. 5xx outage preservation, cookie flags, and security headers.
- Existing parity, identity, and boundary suites preserved (`tests/phase1-foundation.test.ts`, `tests/nclex-identity-and-bff.test.ts`, `tests/backend-and-theme-parity.test.ts`, `tests/preform-parity.test.ts`).

---

## 4. Compatibility Considerations

- Preserves Next.js App Router architecture, existing BFF route paths, `.NET` backend contracts, RN/PN programme isolation, Exam Mode, Tutor Mode, and transparent checkout flow.
- **Production Breaking Requirement (Intentional Security Gate):** Production deployments (`NODE_ENV=production`) will intentionally fail closed if `SKEW_LINE_DOTNET_BASE_URL` is unset or still configured with plain `http://`. The Infrastructure Owner must provision HTTPS on the hosted `.NET` backend and set `SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>` prior to deployment.

---

## 5. Deployment Prerequisites & Operational Approvals

Before merging or deploying to any live environment, the following separately authorized actions are required:
1. **Infrastructure TLS Migration:** Provision DNS + trusted TLS certificate + reverse proxy/LB for the `.NET` backend (`audit_reports/PREPFORD_N_PHASE_D_TLS_MIGRATION_RUNBOOK.md`) and confirm `https://<approved-backend-hostname>/health` returns HTTP 200.
2. **Production Environment Update:** Set `SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>` in production hosting secrets.
3. **Historical Log Incident Response:** Inspect, preserve metadata for, and purge/redact historical external logs containing pre-remediation auth payloads (`audit_reports/PREPFORD_N_PHASE_D_HISTORICAL_LOG_INCIDENT_RUNBOOK.md`).
4. **Session Incident Response:** Evaluate and execute separately authorized session invalidation for tokens issued prior to sanitized logging deployment (`audit_reports/PREPFORD_N_PHASE_D_SESSION_SECURITY_RUNBOOK.md`).
5. **Change Control:** Peer review, commit authorization, PR approval, and explicit production deployment authorization.

---

## 6. Rollback Plan

- **Application Rollback:** Revert the release deployment artifact to the prior approved build if an application regression is detected. Do **not** revert SEC-01/SEC-02/Phase D logging sanitization or disable TLS verification.
- **TLS Cutover Rollback:** Keep port `8008` firewall cutover staged until 24–48 hours of verified HTTPS operation; see `audit_reports/PREPFORD_N_PHASE_D_TLS_MIGRATION_RUNBOOK.md` Section 7.

---

## 7. Outstanding Risks

- **Critical/High (Infrastructure / External):** Hosted `.NET` backend still reported on plaintext HTTP (`http://108.61.9.189:8008`) until Infrastructure Owner completes TLS migration; historical external logs may retain pre-remediation credentials/tokens until inspected and purged.
- **Medium (Architectural):** Browser session cookies (`skew_blanc_session_line`, `skew_blanc_session_badge`) remain JavaScript-readable (`document.cookie`) to populate `x-casto-line`/`x-casto-badge` headers; migration to server-set `HttpOnly` cookies is documented for a future dedicated phase.
- **Low (Scope Hygiene):** Confirm whether `audit_reports/*` should be included in the release commit or tracked in a separate governance PR before staging.
