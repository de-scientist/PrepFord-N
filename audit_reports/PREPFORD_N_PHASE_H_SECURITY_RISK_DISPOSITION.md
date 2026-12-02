# PREPFORD-N — PHASE H SECURITY RISK DISPOSITION

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Review Date (UTC):** `2026-12-02`
- **Gates Covered:** `G-08` (Security Revalidation), `G-12` (Formal Security Lead Approval)
- **Responsible Owners:** Security Lead + Application Security Reviewer

---

## 1. Gate `G-08` — Security Revalidation Record

| Field | Value |
|---|---|
| **Gate ID** | `G-08` |
| **Acceptance Criteria** | Local Phase C–F security controls pass; post-`G-01` HTTPS/TLS security revalidation (10 mandatory checks) passes against the approved HTTPS backend; Security Lead documents risk disposition for non-`HttpOnly` session cookies. |
| **Evidence Source** | Fresh `npm test` (`64/64`, exit `0`), direct inspection of `src/lib/config/backendTransport.ts`, `src/lib/utils/sessions/generateSystemUserSessionCookies.ts`, `src/middleware.ts`, `next.config.ts`, and `audit_reports/PREPFORD_N_PHASE_D_SESSION_SECURITY_RUNBOOK.md`. |
| **Evidence Timestamp (UTC)** | `2026-12-02T09:13:49Z` |
| **Verification Method** | Automated security regression suite (`SEC-01`..`03`, `HTTPS-01`..`07`, `SESS-01`..`04`, `DEF-F-01`..`09`) + direct code verification; post-TLS live verification pending `G-01`. |
| **Evidence Classification** | **PARTIALLY VERIFIED** *(Local security controls: `VERIFIED`; Post-TLS live security revalidation & Security Lead cookie disposition: `MISSING`)* |
| **Responsible Owners** | Security Lead and Application Security Reviewer |
| **Remaining Work** | Execute all 10 post-TLS security revalidation checks once `G-01` closes, and record Security Lead disposition on non-`HttpOnly` session cookies. |
| **Final Status** | **CLOSED — LOCAL ONLY; POST-TLS PENDING** *(unchanged from Phase G)* |

### 1.1 Ten-Point Security Revalidation Checklist

| # | Revalidation Control | Local Code / Unit Status | Post-`G-01` Live HTTPS Status |
|---|---|---|---|
| 1 | Production transport guard tests (`HTTPS-01`..`04`) | **VERIFIED** (`PASS`) | **PENDING (`G-01` OPEN)** |
| 2 | Strict certificate validation & hostname matching (`HTTPS-05`) | **VERIFIED** (`PASS` — zero bypasses in `src/`) | **PENDING (`G-01` OPEN)** |
| 3 | Secure redirect handling (`HTTPS-06`, `SESS-01`) | **VERIFIED** (`PASS` — `redirect: "manual"`) | **PENDING (`G-01` OPEN)** |
| 4 | Sensitive headers (`x-site-key`, `x-casto-line`, `x-casto-badge`) not forwarded to untrusted destinations | **VERIFIED** (`PASS`) | **PENDING (`G-01` OPEN)** |
| 5 | Sensitive logging hygiene on auth/user/support routes (`SEC-01`, `SEC-02`, `SESS-02`, `DEF-F-02`, `DEF-F-04`, `DEF-F-08`) | **VERIFIED** (`PASS`) | **PENDING (`G-01` OPEN)** |
| 6 | Admin authorization on privileged mutation routes (`SEC-03`, `DEF-F-03`, `DEF-F-06`, `DEF-F-07`) | **VERIFIED** (`PASS`) | **PENDING (`G-01` OPEN)** |
| 7 | Pathway & learner ownership enforcement (`ISO-01`..`03`, `STUDY-01`, `SM2-02`, `DEF-F-01`) | **VERIFIED** (`PASS`) | **PENDING (`G-01` OPEN & `G-07` UNVERIFIED)** |
| 8 | Security response headers (`next.config.ts`: `X-Frame-Options: DENY`, `CSP frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) | **VERIFIED** (`PASS` in `SESS-04` & `SEC-HDR-01`) | **PENDING (`G-01` OPEN)** |
| 9 | Session-cookie attributes & lifecycle (`generateSystemUserSessionCookies.ts`, `src/middleware.ts`) | **VERIFIED** (`PASS` — see Section 2 trade-off) | **PENDING (`G-01` OPEN)** |
| 10 | Authentication, logout, and session expiration behavior (`SESS-03`) | **VERIFIED** (`PASS` locally) | **PENDING (`G-01` OPEN & `G-03`/`G-04` BLOCKED)** |

---

## 2. Explicit Reassessment of Non-`HttpOnly` Session-Cookie Trade-Off

Direct re-inspection of `src/lib/utils/sessions/generateSystemUserSessionCookies.ts` (lines 14–75) and `src/middleware.ts` (lines 52–65) confirms the existing authentication architecture was preserved untouched in Phase H:

| Cookie Name | Scope / Purpose | `HttpOnly` | `Secure` (Prod) | `SameSite` | Lifetime |
|---|---|---|---|---|---|
| `skew_blanc_session_line` | JSON map `{ [badge]: token }` read by `renderSystemSessionHeaders()` to attach `x-casto-line` | **No** *(client JS-readable)* | **Yes** | `Strict` | 24 hours (`COOKIE_DAYS = 1`) |
| `skew_blanc_session_badge` | Active session badge read by `renderSystemSessionHeaders()` to attach `x-casto-badge` | **No** *(client JS-readable)* | **Yes** | `Strict` | 24 hours (`COOKIE_DAYS = 1`) |
| `x-site-session` | Auxiliary server middleware session ID (`src/middleware.ts`) | **Yes** | **Yes** | `Lax` | Session |

### 2.1 Risk & Threat Analysis (For Security Lead Disposition)
- **Risk Statement:** Because `skew_blanc_session_line` and `skew_blanc_session_badge` are written and read via `document.cookie`, any Cross-Site Scripting (XSS) vulnerability or compromised third-party browser script executing in the PrepFord-N origin could read the active `x-casto-line` session token and impersonate the learner or administrator until server-side session expiration or revocation.
- **Threat Scenarios:**
  1. Reflected, stored, or DOM-based XSS exfiltrating `document.cookie` to an attacker-controlled endpoint.
  2. Supply-chain compromise of a client-side npm dependency or browser script reading auth cookies.
- **Existing Compensating Controls (Verified Locally):**
  - `SameSite=Strict` blocks cross-site cookie transmission.
  - `Secure` flag enforced in `NODE_ENV=production` prevents plaintext browser-to-Next.js transmission.
  - 24-hour client cookie expiry (`COOKIE_DAYS = 1`) and automatic stale-cookie wipe before every login (`clearAuthSessionCookies()`).
  - Clickjacking & MIME-sniffing protections (`X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`).
  - Low CSRF exposure because BFF mutations require custom `x-casto-line`/`x-casto-badge` headers.
- **Recommended Architectural Remediation (If Not Accepted Long-Term):** Separately authorized follow-up phase migrating `skew_blanc_session_line` and `skew_blanc_session_badge` to server-set `HttpOnly; Secure; SameSite=Lax` cookies issued by Next.js auth BFF routes, paired with explicit CSRF protection (`Origin`/`Referer` verification or synchronizer tokens).
- **Security Lead Disposition Status:** **NOT YET ASSESSED (`MISSING`)** — Accountable risk owner, formal acceptance/rejection decision, and review/expiry date have not been supplied.

---

## 3. Gate `G-12` — Formal Security Lead Approval Matrix

| Field | Value |
|---|---|
| **Gate ID** | `G-12` |
| **Acceptance Criteria** | Written Security Lead disposition covering all 8 security domains with explicit risk decision, named risk owner, and review date. |
| **Evidence Source** | None supplied in Phase H. |
| **Evidence Timestamp (UTC)** | `2026-12-02` |
| **Verification Method** | Governance record check. |
| **Evidence Classification** | **MISSING** |
| **Responsible Owner** | Security Lead |
| **Remaining Work** | Complete `G-02` closure, post-`G-01` `G-08` revalidation, live `G-07` review, and issue signed Security Lead disposition below. |
| **Final Status** | **OPEN** |

### 3.1 Required Security Lead Risk Disposition Table (Awaiting Signature)

| # | Security Posture Domain | Disposition *(Accepted / Accepted with conditions / Requires remediation / Not yet assessed)* | Accountable Risk Owner | Review / Expiry Date |
|---|---|---|---|---|
| 1 | Historical log incident closure (`G-02`) | **Not yet assessed** *(Blocker — `G-02` OPEN)* | Security Lead | *Pending* |
| 2 | Session token exposure & revocation decision | **Not yet assessed** *(Blocker — `G-02` OPEN)* | Security Lead + Backend Owner | *Pending* |
| 3 | Credential rotation / password-PIN reset decision | **Not yet assessed** *(Blocker — `G-02` OPEN)* | Security Lead + Product Owner | *Pending* |
| 4 | Non-`HttpOnly` session-cookie trade-off (`skew_blanc_session_*`) | **Not yet assessed** *(Formal disposition required)* | Security Lead | *Pending* |
| 5 | Production HTTPS/TLS security posture (`G-01`, post-TLS `G-08`) | **Not yet assessed** *(Blocker — `G-01` OPEN)* | Infrastructure Owner + Security Lead | *Pending* |
| 6 | Admin authorization & live learner/pathway isolation (`G-07`) | **Not yet assessed** *(Local PASS; live `G-07` UNVERIFIED)* | Security Lead + Backend Owner | *Pending* |
| 7 | Outstanding non-blocking backend dependencies (`G-10` CAT, `G-11` SM-2) | **Not yet assessed** *(Honest pending / 501 verified locally)* | Backend Owner + Product Owner | *Pending* |
| 8 | Conditions imposed on production release | **Not yet assessed** | Security Lead | *Pending* |
