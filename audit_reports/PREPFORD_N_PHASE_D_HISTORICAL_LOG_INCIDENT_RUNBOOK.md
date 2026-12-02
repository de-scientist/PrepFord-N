# PREPFORD-N — PHASE D HISTORICAL LOG INCIDENT-RESPONSE RUNBOOK

- **Project:** PrepFord-N
- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Baseline Commit:** `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Phase:** Phase D — Operational Security Hardening & Release Preparation
- **Document Classification:** Operational Incident-Response Procedure (Preparation Only — No Live Actions Executed)
- **Date:** 2026-12-01

> [!CAUTION]
> **Execution Boundary:** This runbook defines the investigation, preservation, redaction/purge, and credential-response procedures for historical server logs. **No external log inspection, log deletion, session revocation, or candidate password/PIN reset was executed during Phase D.** Every operational action below requires explicit authorization from the designated owners in Section 5.

---

## 1. EXPOSURE SCOPE & EVIDENCE CLASSIFICATION

### 1.1 Confirmed vs. Unknown Exposure Classification

| Aspect | Classification | Basis / Evidence |
| :--- | :--- | :--- |
| **Vulnerable logging in Git history** | **Confirmed from source evidence** | Commit `10644baf777fbf6b683c0cb374ab6cc9862b751a` (2026-11-24 09:00:06 +0300) introduced raw `console.log(JSON.stringify(body))`, `console.log(responseBody)`, and raw `x-casto-line`/`x-casto-badge` logging across auth and system BFF routes. |
| **Persistence of vulnerable code through baseline** | **Confirmed from source evidence** | Vulnerable statements remained unmodified in committed Git history through `HEAD` (`345431e4d69bee9d1cd06da3bfc0e96b08d25919`). Phase C and Phase D fixes exist only in the uncommitted local working tree. |
| **Additional logging paths discovered in Phase D** | **Confirmed from source evidence** | Phase D full-tree inspection identified additional routes still logging sensitive payloads/tokens after Phase C: `recovery/password`, `recovery/social`, `social/onetap`, `support/password`, `support/2fa`, `logout`, and `system/role`. All were sanitized in Phase D. |
| **Local / development stdout exposure** | **Plausible from source behavior** | Any local `next dev` or staging execution processing login, registration, password recovery, or session requests emitted credentials/tokens to stdout. |
| **External production/staging log ingestion** | **Unknown (historical logs inaccessible)** | No hosting manifest (`vercel.json`, `Dockerfile`, CI/CD YAML, Datadog/CloudWatch config) exists in the repository; external log sinks and retention windows cannot be verified from the repository alone. |
| **Historical log deletion or absence of compromise** | **Not established** | Removing `console.log` statements from current source code does **not** remove previously written logs from external collectors. |

### 1.2 Affected Credential & Token Types

1. **Candidate Passwords** (`password`, `passwordConfirmation`) — Login, registration, password/social recovery, and support password routes.
2. **Candidate PINs** (`pin`, `pinConfirmation`) — PIN-based login, registration, and recovery routes.
3. **Recovery / Verification Codes** (`code`) — Password and social account recovery routes.
4. **Active Session Tokens & Badges** (`x-casto-line`, `x-casto-badge`, `user.castoLine`, `user.castoBadge`) — Session verification, One Tap login response, user management, and role management routes.
5. **Candidate PII** (`email`, `phone`, `username`, `ipAddress`, `fingerprint`) — Raw request and response bodies logged to stdout.

### 1.3 Affected Source Paths & Remediation Timeline

| Source File | Historical Logging Defect | Introduced In | Remediated In (Uncommitted Local Tree) |
| :--- | :--- | :--- | :--- |
| `src/app/api/auth/login/route.ts` | `console.log(JSON.stringify(body))`, `console.log(responseBody)` | `10644baf` (2026-11-24) | Phase C (SEC-01) |
| `src/app/api/auth/register/route.ts` | `console.log(JSON.stringify(body))`, `console.log(responseBody)` | `10644baf` (2026-11-24) | Phase C (SEC-01) |
| `src/app/api/auth/session/route.ts` | Raw `castoLine` and `castoBadge` printed to stdout | `10644baf` (2026-11-24) | Phase C (SEC-02) |
| `src/app/api/users/user/route.ts` | Raw request body and raw session headers printed to stdout | `10644baf` (2026-11-24) | Phase C (SEC-01/SEC-02) |
| `src/app/api/users/seed/route.ts` | Raw backend response body printed to stdout | `10644baf` (2026-11-24) | Phase C (SEC-01) |
| `src/app/api/auth/recovery/password/route.ts` | `console.log(JSON.stringify(body))` (passwords, PINs, OTP codes) and `responseBody` | `10644baf` (2026-11-24) | Phase D |
| `src/app/api/auth/recovery/social/route.ts` | `console.log(JSON.stringify(body))` and `responseBody` | `10644baf` (2026-11-24) | Phase D |
| `src/app/api/auth/social/onetap/route.ts` | `console.log(responseBody)` containing `user.castoLine` and `user.castoBadge` | `10644baf` (2026-11-24) | Phase D |
| `src/app/api/auth/logout/route.ts` | `console.log(responseBody)` | `10644baf` (2026-11-24) | Phase D |
| `src/app/api/auth/support/password/route.ts` | `console.log(JSON.stringify(body))` and `responseBody` | `10644baf` (2026-11-24) | Phase D |
| `src/app/api/auth/support/2fa/route.ts` | `console.log(JSON.stringify(body))` and `responseBody` | `10644baf` (2026-11-24) | Phase D |
| `src/app/api/system/role/route.ts` | Raw `"x-casto-line"` and `"x-casto-badge"` tokens, raw `body` and `responseBody` | `10644baf` (2026-11-24) | Phase D |

### 1.4 Exposure Window & Retention Unknowns

- **Start of Vulnerable Window:** `2026-11-24T09:00:06+03:00` (commit `10644baf`) — or earlier if the upstream `PREform` / `PrepFord` template was deployed before this repository was initialized.
- **End of Vulnerable Window:** **Not yet closed in live environments** until the Phase C + Phase D remediations are committed, approved, and deployed to every active environment.
- **Retention Unknowns:** Log retention periods for any hosting provider (Vercel runtime logs, AWS CloudWatch, Datadog, VPS journald/PM2/Docker logs) are not recorded in this repository and must be confirmed by the Infrastructure Owner.

---

## 2. LOG INVESTIGATION PROCEDURE

> [!IMPORTANT]
> **Safe Search Hygiene:** Never enter actual candidate passwords, PINs, recovery codes, or session token strings into search queries, CLI arguments, screenshots, incident tickets, or chat logs. Search exclusively using route markers, log prefixes, and timestamp ranges.

### 2.1 Candidate Hosting & Log Destinations to Verify

Because no deployment manifest is committed in the repository, the Infrastructure Owner must first confirm which environments ran commits `10644baf`..`345431e4` (or earlier):

| Destination | Owner | Identification Method | Typical Retention (Confirm Actual) | Safe Search Markers (No Secrets) |
| :--- | :--- | :--- | :--- | :--- |
| **Vercel Runtime Logs / Log Drains** | Cloud / Frontend Platform Owner | Vercel Project ID + Deployment IDs for `PrepFord-N` / `PrepFord` | 1 hour (Hobby) to 30 days (Enterprise), or longer if Log Drain enabled | Path `/api/auth/login`, `/api/auth/register`, `/api/auth/session`, `/api/auth/recovery/password`, or prefix `"Request body:"`, `"Forwarding Session Headers"` |
| **AWS CloudWatch Logs** | Cloud Infrastructure Owner | Log Group `/aws/...` or ECS/EC2/Amplify stream name | Configurable (7 days to indefinite) | Filter pattern `"?\"Request body:\" ?\"Forwarding Session Headers\" ?\"Backend Response Body\""` scoped to exposure date range |
| **Datadog / Third-Party SIEM** | Observability / Security Owner | Service tag (`prepford`, `castoline`, `nextjs`) + env (`production`, `staging`) | 15–90 days (plus cold archives) | `service:prepford ("Request body:" OR "Forwarding Session Headers" OR "recovery/password route")` |
| **Self-Hosted VPS / Container Logs (PM2, systemd/journald, Docker)** | Systems / Server Administrator | Hostname, PM2 process name, container ID, `/var/log/*` | Logrotate policy (confirm `/etc/logrotate.d/*`) | Time-bounded `journalctl --since ... --until ...` or `grep -c` counting occurrences of route markers without printing matching lines |

### 2.2 Evidence Preservation Before Purge

Before any log purge or redaction is authorized:
1. Record the **incident window** (earliest and latest timestamps of matching log entries).
2. Record **counts** of affected log entries per route (not the credential values themselves).
3. Record **who had read access** to the log sink during the exposure window (IAM users, Vercel team members, Datadog roles, SSH/VPS users) and export **audit/access logs** showing whether any unauthorized actor queried or exported the logs.
4. Preserve the metadata summary in a restricted incident-response folder accessible only to Security Leadership.

### 2.3 Purge / Redaction & Verification Procedure

1. **Deploy sanitized code first** (after separate release approval) so new requests no longer emit credentials/tokens.
2. **Execute provider-supported purge/deletion:**
   - **Vercel:** Delete affected log drains / rotate retention or confirm ephemeral runtime log expiry beyond retention window.
   - **CloudWatch:** Delete affected log streams or set retention policy to minimum and verify expiration (note: CloudWatch does not support single-line in-place redaction; stream deletion is required).
   - **Datadog / SIEM:** Submit a log deletion / retention-drop request for the affected index/time window and disable rehydration of affected S3/GCS archives.
   - **VPS / Container:** Rotate and securely truncate/remove historical log files (`truncate -s 0` / `shred` where permitted by OS/filesystem) and restart logging daemon.
3. **Post-Purge Verification:**
   - Re-run the safe marker query (`"Request body:"`, `"Forwarding Session Headers"`) across the exposure time window and confirm **0 matching records** remain.
   - Capture verification timestamp, operator identity, and confirmation output (without sensitive data) in the incident ticket.

---

## 3. RISK-BASED CREDENTIAL & SESSION RESPONSE

| Response Action | Risk Trigger | Recommended Action (Requires Separate Authorization) |
| :--- | :--- | :--- |
| **Active Session Invalidation** | **High** if any staging/production environment ran vulnerable code within the active session TTL window | Coordinate with `.NET` backend owner to invalidate sessions issued prior to sanitized deployment (see `PREPFORD_N_PHASE_D_SESSION_SECURITY_RUNBOOK.md`). |
| **Candidate Password / PIN Reset Campaign** | **High** if production candidate logins/registrations/recoveries were ingested into persistent external logs with broad or unverified access; **Low/Not Required** if confirmed that only local developer test accounts ever ran the vulnerable code | If real candidate credentials were logged in a persistent sink, require password/PIN reset on next login for affected accounts identified by timestamp/email metadata. |
| **Candidate Notification** | Required by applicable privacy/breach-notification policy if real candidate credentials were exposed to unauthorized parties or persistent logs with unverified access | Legal/Compliance and Security Leadership determine notification scope, timing, and wording based on forensic access-log review. |
| **Historical Access Log Investigation** | **Mandatory** for any shared staging or production log sink | Inspect IAM/platform audit logs to determine whether any account queried, downloaded, or exported log streams during the exposure window. |

---

## 4. APPROVAL MATRIX

No operational step in this runbook may be executed without explicit written approval from the designated authority:

| Action | Required Approver(s) | Status |
| :--- | :--- | :--- |
| External log inspection & audit-log review | Security Lead + Infrastructure Owner | **Not Authorized / Not Executed** |
| External log purge or redaction | Infrastructure Owner + Security Lead (+ Legal if preservation hold applies) | **Not Authorized / Not Executed** |
| Bulk or targeted session invalidation | Backend Engineering Owner + Security Lead | **Not Authorized / Not Executed** |
| Candidate password / PIN reset campaign | Product Owner + Security Lead + Operations Lead | **Not Authorized / Not Executed** |
| Candidate breach / security notification | Legal / Compliance + Executive Sponsor + Security Lead | **Not Authorized / Not Executed** |
