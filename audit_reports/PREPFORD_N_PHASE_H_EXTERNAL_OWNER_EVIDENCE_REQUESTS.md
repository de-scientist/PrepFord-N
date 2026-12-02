# PREPFORD-N — PHASE H EXTERNAL OWNER EVIDENCE REQUESTS

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Document Date (UTC):** `2026-12-02`
- **Phase:** Phase H — External Gate Closure Coordination, Evidence Verification & Final Release Readiness
- **Purpose:** Actionable, owner-specific evidence requests and closure criteria for every outstanding external release gate (`G-01` through `G-08`, `G-10`–`G-13`).

> [!IMPORTANT]
> **Evidence Handling & Security Hygiene:** Never transmit passwords, PINs, session tokens, cookies, private keys, or raw sensitive log records in source files, reports, Git commits, terminal transcripts, or ordinary chat messages. Supply non-production QA credentials exclusively through an approved secure secrets channel and sanitize all audit outputs prior to attachment.

---

## 1. Evidence Delivery Summary (As of 2026-12-02)

| Owner | Assigned Gates | Evidence Received in Phase H | Current Delivery Status |
|---|---|---|---|
| **Infrastructure Owner** | `G-01`, `G-02` (co-owner), `G-03`–`G-06` (env dependency) | None | **MISSING** |
| **Security Lead** | `G-02`, `G-07` (co-owner), `G-08`, `G-12` | None | **MISSING** |
| **QA / Product Owner** | `G-03`, `G-04`, `G-05`, `G-06`, `G-07` | None | **MISSING** |
| **Backend Owner** | `G-05`, `G-06`, `G-07` (co-owner), `G-10`, `G-11` | None | **MISSING** (`G-10`/`G-11` non-blocking) |
| **Release Manager / Repository Owner** | `G-13` | None | **MISSING** |

---

## 2. Infrastructure Owner — Evidence Request Package

### Request `INFRA-REQ-01` (`G-01` — Production HTTPS/TLS Migration)
- **Gate Identifier:** `G-01`
- **Responsible Owner:** Infrastructure Owner
- **Current Status:** `OPEN` (Evidence Classification: `MISSING` for target HTTPS host; `FAILED` for raw IPv4 TLS)
- **Reference Runbook:** `audit_reports/PREPFORD_N_PHASE_D_TLS_MIGRATION_RUNBOOK.md`
- **Required Evidence:**
  1. Written confirmation of the **approved production backend FQDN** (e.g., `https://<approved-backend-hostname>`).
  2. DNS resolution record (`A`/`AAAA`) confirming the approved hostname resolves to the managed TLS terminator / backend host.
  3. Trusted CA-issued X.509 certificate details: **Subject**, **Issuer**, **Validity period (`NotBefore` / `NotAfter`)**, **SAN hostname coverage**, and automated renewal configuration.
  4. Output of a strict TLS 1.2/1.3 handshake (`openssl s_client -servername <host> -connect <host>:443` or Node `tls.connect` with `rejectUnauthorized: true`) confirming zero certificate errors and valid SNI.
  5. Successful HTTPS health check (`GET https://<approved-backend-hostname>/health` -> `HTTP 200`).
  6. Confirmation that required Castoline `.NET` API contracts are reachable over HTTPS without unexpected cross-origin or HTTPS-to-HTTP downgrade redirects.
  7. Firewall / network security group / loopback-binding evidence confirming legacy plaintext TCP port `8008` is no longer publicly accessible (or an approved, time-bounded compensating network restriction).
  8. Confirmation that the target production and staging deployment environments configure `SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>` (and never commit secrets to Git).
- **Acceptance Criteria:**
  - Strict TLS validation passes with zero bypasses (`rejectUnauthorized: true`, no `NODE_TLS_REJECT_UNAUTHORIZED=0`, no self-signed certificates).
  - `GET /api/system/backends` on a production-mode build reports `dotnet.productionCompliant: true` and `dotnet.isHttps: true`.
  - Plain HTTP requests remain rejected by `validateBackendBaseUrl()` with zero fallback.
  - External TCP `8008` access is closed or restricted under documented approval.
- **Consequence of Non-Delivery:** `G-01` remains `OPEN`; `G-03`–`G-08` cannot be executed or revalidated against production-compliant transport; **production release remains blocked**.

### Request `INFRA-REQ-02` (`G-02` — External Log-Sink Inventory & Containment Support)
- **Gate Identifier:** `G-02`
- **Responsible Owner:** Infrastructure Owner (co-owned with Security Lead)
- **Current Status:** `OPEN` (Evidence Classification: `MISSING`)
- **Reference Runbook:** `audit_reports/PREPFORD_N_PHASE_D_HISTORICAL_LOG_INCIDENT_RUNBOOK.md`
- **Required Evidence:**
  1. Complete inventory of all log sinks that ingested PrepFord / PrepFord-N runtime output during commit range `10644baf` through `345431e4` (application stdout/stderr, hosting provider runtime logs, log drains, container/VPS logs, centralized SIEM/monitoring systems, and log backups/archives).
  2. Exact deployment history (environments, timestamps, commit SHAs) for the exposure window beginning `2026-11-24T09:00:06+03:00`.
  3. Safe-marker audit counts (never raw secret values) confirming whether sensitive auth payloads/tokens were retained in each sink.
  4. Retention policies, access-control lists (IAM/team roles), and platform audit logs showing who queried or exported logs during the exposure window.
  5. Verifiable purge/redaction/containment evidence (and post-purge zero-match confirmation) where retention occurred and purge is authorized by Security Lead.
- **Acceptance Criteria:** Every in-scope log destination is inventoried, audited, and either confirmed clean or purged/contained with verifiable operator timestamps and zero raw secret leakage.
- **Consequence of Non-Delivery:** Security Lead cannot close `G-02` or approve `G-12`; **production release remains blocked**.

---

## 3. Security Lead — Evidence Request Package

### Request `SEC-REQ-01` (`G-02` — Historical Log Incident Closure & Credential/Session Disposition)
- **Gate Identifier:** `G-02`
- **Responsible Owner:** Security Lead (co-owned with Infrastructure Owner)
- **Current Status:** `OPEN` (Evidence Classification: `MISSING`)
- **Required Evidence:**
  1. Review and formal acceptance of Infrastructure Owner's log-sink inventory, safe-marker audit results, and IAM/access-log review (`INFRA-REQ-02`).
  2. Classification of potentially exposed data categories (passwords, PINs, OTP/recovery codes, `x-casto-line`/`x-casto-badge` session tokens, candidate PII).
  3. Written determination on whether unauthorized access to affected logs occurred.
  4. Written disposition on **active session revocation** (none / targeted / account-wide / global signing-key rotation) and **credential rotation / candidate password-PIN reset** (including user notification determination with Legal/Compliance if applicable).
  5. Signed incident closure decision referencing ticket/record ID and verification timestamps.
- **Acceptance Criteria:** Formal written Security Lead closure decision covering all 11 incident-response elements in Phase H Section 4 (`G-02`), backed by verifiable audit/containment evidence.
- **Consequence of Non-Delivery:** `G-02` and `G-12` remain `OPEN`; **production release remains blocked**.

### Request `SEC-REQ-02` (`G-08` & `G-12` — Non-`HttpOnly` Session-Cookie Disposition & Formal Security Approval)
- **Gate Identifiers:** `G-08`, `G-12`
- **Responsible Owner:** Security Lead (with Application Security Reviewer for post-TLS technical revalidation)
- **Current Status:** `G-08`: `CLOSED — LOCAL ONLY; POST-TLS PENDING`; `G-12`: `OPEN` (Evidence Classification: `PARTIALLY VERIFIED` for `G-08` local, `MISSING` for `G-08` post-TLS & `G-12`)
- **Reference Runbook:** `audit_reports/PREPFORD_N_PHASE_D_SESSION_SECURITY_RUNBOOK.md`
- **Required Evidence:**
  1. Written risk disposition for client-readable (non-`HttpOnly`) cookies `skew_blanc_session_line` and `skew_blanc_session_badge`:
     - Risk and threat scenarios (XSS token exfiltration).
     - Evaluation of compensating controls (`SameSite=Strict`, `Secure` in prod, 24h expiry, `X-Frame-Options: DENY`, `CSP frame-ancestors 'none'`, custom header CSRF resistance).
     - Explicit decision: **Accepted**, **Accepted with conditions**, or **Rejected / Requires remediation**.
     - Named accountable risk owner and mandatory review/expiry date.
  2. Written Security Lead approval (`G-12`) covering all 8 mandatory posture domains:
     1. Historical log incident closure (`G-02`).
     2. Session token exposure and revocation decision.
     3. Credential rotation decision.
     4. Non-`HttpOnly` session-cookie risk.
     5. Post-`G-01` HTTPS/TLS security posture.
     6. Admin authorization and live learner/pathway isolation (`G-07`).
     7. Outstanding backend dependencies (`G-10`, `G-11`) and accepted risks.
     8. Any conditions imposed on production release.
- **Acceptance Criteria:** Every risk item explicitly marked `Accepted`, `Accepted with conditions`, `Requires remediation`, or `Not yet assessed` with named risk owner and review date; post-`G-01` revalidation completed with zero unresolved critical/high findings.
- **Consequence of Non-Delivery:** `G-08` (post-TLS) and `G-12` remain open; **production release remains blocked**.

---

## 4. QA / Product Owner — Evidence Request Package

### Request `QA-REQ-01` (`G-03`, `G-04`, `G-05`, `G-06`, `G-07` — Non-Production Test Accounts & Live Authenticated Acceptance)
- **Gate Identifiers:** `G-03`, `G-04`, `G-05`, `G-06`, `G-07`
- **Responsible Owner:** QA / Product Owner (with Infrastructure Owner for `G-01` HTTPS environment and Backend Owner for entitlement/isolation confirmation)
- **Current Status:** `G-03`–`G-06`: `BLOCKED`; `G-07`: `UNVERIFIED` (Evidence Classification: `MISSING` for live authenticated execution)
- **Required Evidence:**
  1. Provisioning of **dedicated non-production test accounts** delivered via approved secure channel (never real customer accounts, never committed to Git or pasted in chat):
     - Non-production **NCLEX-RN** learner account (`PREPFORD_QA_RN_EMAIL` / `PREPFORD_QA_RN_PASSWORD`).
     - Non-production **NCLEX-PN** learner account (`PREPFORD_QA_PN_EMAIL` / `PREPFORD_QA_PN_PASSWORD`).
     - Non-production **active-subscription** learner account (`G-05`).
     - Non-production **unsubscribed** learner account (`G-06`).
     - Secondary non-production learner account (Learner B) for live cross-learner isolation probing (`G-07`).
  2. Executed Playwright browser QA run (`npm run qa:browser`) against the approved HTTPS-backed environment with `AUTH-RN-01` and `AUTH-PN-01` passing (`0` skipped, `0` failed).
  3. Sanitized execution evidence (test IDs, environment, UTC timestamp, browser version, pass/fail matrix, HTTP status/body absence proofs) covering:
     - `G-03`: Full 12-point RN authenticated acceptance (login, `NCLEX_RN` identity, RN categories, 6-step NCJMM, weak areas/readiness, honest CAT pending, Study Hub & protected document viewer, RN flashcards, session persistence & logout, subscription-gated launch, zero PN leakage, zero unauthorized learner access).
     - `G-04`: Full 12-point PN authenticated acceptance (login, `NCLEX_PN` identity, PN categories, 4-step PN Safe Practice Cycle, 8 PN Client-Needs mappings, PN DIY launcher, Study Hub & document viewer, PN flashcards, session persistence & logout, subscription-gated launch, zero RN leakage, zero unauthorized learner access).
     - `G-05` & `G-06`: Subscribed launch success, unsubscribed server-side `402`/`403` gating and checkout/subscription presentation, manipulated client-side `isSubscribed` bypass tests, pathway mismatch tests, and invalid exam/mode parameter tests (with zero live payment mutations).
     - `G-07`: Controlled unauthorized cross-pathway (RN <-> PN) and cross-learner (Learner A <-> Learner B) probes across dashboard, results, DIY records, flashcards, study documents, and subscription entitlements verifying both HTTP rejection (`401`/`403`) and absence of unauthorized data in response bodies.
  4. Written Product Owner acceptance statement confirming RN/PN clinical fidelity and subscription UX.
- **Acceptance Criteria:** All authenticated journeys (`G-03`–`G-07`) execute end-to-end against an HTTPS-backed non-production environment and pass with zero cross-pathway or cross-learner leakage.
- **Consequence of Non-Delivery:** `G-03`–`G-06` remain `BLOCKED`, `G-07` remains `UNVERIFIED`, and **production release remains blocked**.

---

## 5. Backend Owner — Evidence Request Package

### Request `BE-REQ-01` (`G-01`, `G-05`, `G-06`, `G-07`, `G-10`, `G-11` — Backend HTTPS Contracts, Entitlement Enforcement & Roadmap Confirmation)
- **Gate Identifiers:** `G-01` (contract support), `G-05`, `G-06`, `G-07` (co-owner), `G-10`, `G-11`
- **Responsible Owner:** Backend Owner (Hosted Castoline `.NET` API)
- **Current Status:** `G-05`/`G-06`: `BLOCKED`; `G-07`: `UNVERIFIED`; `G-10`/`G-11`: `CLOSED — NON-BLOCKING`
- **Required Evidence:**
  1. Confirmation that all required `.NET` authentication, session, assessment, DIY exam launch, document, and subscription endpoints function identically behind the new HTTPS terminator (`G-01`) with correct `X-Forwarded-Proto` handling (no HTTP downgrade redirects).
  2. Confirmation of server-side subscription entitlement enforcement on `POST /api/castoline/strata/assessment/exams/diy/learning/store` returning `402`/`403` for unsubscribed learners regardless of client payload (`G-05`, `G-06`).
  3. Confirmation of server-side session TTL, sliding expiration policy, and administrative session-revocation capability (supports `G-02` / `G-12`).
  4. Confirmation of backend learner-ownership and pathway-scoping enforcement across results, DIY exams, documents, and entitlements (`G-07`).
  5. Written status confirmation for non-blocking deferred contracts:
     - `G-10`: CAT IRT endpoints (`POST /api/castoline/strata/assessment/cat/sessions`, `.../next`).
     - `G-11`: SM-2 flashcard persistence endpoints (`POST /api/castoline/strata/study/flashcards/review`, `GET .../decks`).
- **Acceptance Criteria:** HTTPS backend contracts verified; server-side entitlement and isolation confirmed during `G-05`–`G-07`; deferred contracts (`G-10`, `G-11`) explicitly acknowledged as out-of-scope for initial release.
- **Consequence of Non-Delivery:** `G-05`–`G-07` cannot be closed with authoritative backend confirmation (`G-10` and `G-11` remain non-blocking as long as honest pending UI/501 behavior is preserved).

---

## 6. Release Manager / Repository Owner — Evidence Request Package

### Request `REL-REQ-01` (`G-13` — Release Governance Authorization)
- **Gate Identifier:** `G-13`
- **Responsible Owner:** Release Manager / Repository Owner
- **Current Status:** `OPEN` (Evidence Classification: `MISSING`)
- **Required Evidence:**
  1. Approved release version/tag and target commit baseline.
  2. Approved target branch (`main`) and remote PR destination (`origin` vs. `upstream`).
  3. Named authorized code, security, and QA reviewers.
  4. Verification of closed prerequisite gates (`G-01`–`G-09`, `G-12`).
  5. Explicit written authorization for Git staging (using the controlled exclusion list excluding `.env.local` and `.tmp-qa/`), commit, push, and remote PR creation.
  6. Named deployment owner and approved deployment window.
  7. Named rollback owner and signed rollback procedure.
- **Acceptance Criteria:** Completed and signed Release Governance Authorization record (`audit_reports/PREPFORD_N_PHASE_H_RELEASE_GOVERNANCE_PACKAGE.md`).
- **Consequence of Non-Delivery:** `G-13` remains `OPEN`; **no Git staging, commit, push, PR publication, or production deployment may occur**.
