# PREPFORD-N — PHASE I CORRECTION: EXTERNAL DEPENDENCY REGISTER

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Register Date (UTC):** `2026-12-02`
- **Purpose:** Explicitly separate Infrastructure Owner, Backend Owner, Security Lead, QA / Product Owner, Release Manager / Repository Owner, and Application Team responsibilities following verification of `https://explicitbackend.com`.

---

## 1. Responsibility Boundary Summary

| Role / Team | Can Perform | Cannot Perform |
|---|---|---|
| **Application Team** | Verify canonical HTTPS/TLS and read-only API contracts via `https://explicitbackend.com`; maintain BFF transport guards, tenant headers, logging hygiene, and BFF auth checks; update production env config when authorized; run automated & browser QA once credentials are supplied. | Administer Caddy, Let's Encrypt, server OS, or firewall rules; close port `8008`; audit/purge external log sinks; invent QA accounts; self-approve `G-12` or `G-13`. |
| **Infrastructure Owner** | Restrict/close external plaintext port `8008`; manage Caddy/TLS/HSTS configuration; supply external log-sink inventory, IAM audit, and purge receipts for `G-02`; confirm production environment configuration. | Certify application-level BFF/UI acceptance without QA execution. |
| **Backend Owner (.NET / Castoline)** | Confirm/harden backend authentication on `/subscription/packages/list/absolute` and `/exams/results/list/absolute`; confirm entitlement `402`/`403` contracts; provision or confirm non-production QA entitlement state; own future CAT IRT (`G-10`) & SM-2 (`G-11`) contracts. | Grant Security Lead (`G-12`) or Release Manager (`G-13`) approvals. |
| **Security Lead** | Lead/close external historical log incident (`G-02`); issue formal risk disposition on non-`HttpOnly` session cookies (`skew_blanc_session_line`, `skew_blanc_session_badge`); review unauthenticated backend read exposure & HSTS posture; issue signed `G-12` approval. | Skip mandatory evidence for external log audit/purge or live isolation. |
| **QA / Product Owner** | Supply dedicated, approved non-production RN, PN, subscribed, unsubscribed, and Learner A/B accounts via an authorized secure channel; co-sign authenticated acceptance (`G-03`–`G-07`). | Substitute production learner accounts for QA testing. |
| **Release Manager / Repository Owner** | Verify closure of prerequisite gates (`G-01`–`G-08`, `G-12`) and issue signed `G-13` release governance authorization (commit/version, branch, PR destination, reviewers, deployment window, rollback plan). | Authorize production deployment while mandatory blockers remain open. |

---

## 2. Active External & Cross-Team Dependency Register

| Dep ID | Gate(s) | Dependency / Action Required | Accountable Owner | Current Status | Blocking? | Evidence Required for Closure |
|---|---|---|---|---|---|---|
| **EXT-01** | `G-01` | Restrict or disable public external access to legacy plaintext port `8008` (`http://108.61.9.189:8008/health` returned `HTTP 200` in Phase I). | **Infrastructure Owner** | **OPEN** *(Inherited `HTTP 200` evidence)* | **YES (Blocker)** | Written firewall/network restriction confirmation + independent probe confirming port `8008` is no longer publicly reachable over plaintext HTTP. |
| **EXT-02** | `G-01`, `G-08` | Confirm/apply production environment configuration (`SKEW_LINE_DOTNET_BASE_URL=https://explicitbackend.com`, `SKEW_LINE_APP_DEBUG=false`, production RN/PN dashboard URLs). | **Infrastructure Owner + Application Team** | **OPEN** *(`.env.local` still points to `http://108.61.9.189:8008`)* | **YES (Blocker)** | Verified production deployment env configuration metadata showing `productionCompliant: true` and zero localhost/HTTP values. |
| **EXT-03** | `G-01`, `G-08`, `G-12` | Review absence of `Strict-Transport-Security` (HSTS) header on `https://explicitbackend.com` (Caddy reverse proxy). | **Infrastructure Owner + Security Lead** | **OPEN** *(Direct observation)* | **Conditional (`G-08`/`G-12`)** | Either HSTS enabled on Caddy or documented Security Lead acceptance. |
| **EXT-04** | `G-02` | External historical log incident closure for commits `10644baf`..`345431e4` (log-sink inventory, search/audit results, exposure assessment, IAM review, purge/retention receipts, session revocation & credential rotation decisions, signed closure). | **Security Lead + Infrastructure Owner** | **OPEN** *(All external artifacts `MISSING`)* | **YES (Blocker)** | Separate verifiable evidence for Audit, Containment, Purge/Retention, Revocation/Rotation Disposition, and signed Security Lead closure statement. |
| **EXT-05** | `G-03`, `G-04`, `G-05`, `G-06`, `G-07` | Provision and securely deliver dedicated non-production QA accounts: RN, PN, Subscribed, Unsubscribed, and Learner A/B (with email verification & pathway/entitlement state configured). | **QA / Product Owner + Backend Owner** | **OPEN** *(All `QA_*` env vars `False`)* | **YES (Blocker)** | Secure out-of-band credential delivery + execution of `AUTH-RN-01`, `AUTH-PN-01`, `G-05`/`G-06` subscription tests, and `G-07` 6-domain isolation matrix. |
| **EXT-06** | `G-07`, `G-08`, `G-12` | Evaluate and remediate unauthenticated backend read exposure on `GET /api/castoline/nexus/subscription/packages/list/absolute` and `GET /api/castoline/strata/assessment/exams/results/list/absolute`, plus add `verifyLearnerSession(req)` + ownership scoping to PrepFord-N BFF `src/app/api/nexus/dominion/subscription/package/route.ts` `GET`. | **Backend Owner + Security Lead + Application Team** | **NEWLY IDENTIFIED (OPEN)** *(Direct observation)* | **YES (Security Blocker)** | Backend auth enforcement or verified BFF session+ownership enforcement on `subscription/package` `GET`, confirmed by Security Lead. |
| **EXT-07** | `G-08`, `G-12` | Formal Security Lead risk disposition for non-`HttpOnly` session cookies (`skew_blanc_session_line`, `skew_blanc_session_badge`) and signed `G-12` approval across all security domains. | **Security Lead** | **OPEN** *(`MISSING`)* | **YES (Blocker)** | Signed risk disposition (decision, owner, conditions, review date) + signed `G-12` approval. |
| **EXT-08** | `G-13` | Formal Release Manager / Repository Owner release governance authorization. | **Release Manager / Repository Owner** | **OPEN** *(`MISSING`)* | **YES (Blocker)** | Signed `G-13` authorization covering version/commit, branch, PR destination, reviewers, deployment window, and rollback plan. |
| **EXT-09** | `G-10` | Future hosted CAT IRT adaptive engine API contract. | **Backend Owner** | **DEFERRED (Non-Blocking)** | **No** | Honest `Backend Pending` UI preserved; tracked post-release. |
| **EXT-10** | `G-11` | Future hosted SM-2 flashcard persistence endpoint (`POST /api/castoline/strata/study/flashcards/review`). | **Backend Owner** | **DEFERRED (Non-Blocking)** | **No** | Honest HTTP `501` & `In-Session SM-2 Mode` preserved; tracked post-release. |

---

## 3. Resolved / Superseded Items from Prior Phase I

| Prior Item | Previous Phase I Status | Phase I Correction Status | Basis |
|---|---|---|---|
| Approved production HTTPS hostname & DNS | `MISSING` | **RESOLVED (`VERIFIED`)** | `explicitbackend.com` resolves to `108.61.9.189`. |
| Trusted CA TLS 1.3 certificate & SAN match | `MISSING` / raw IP `EPROTO` | **RESOLVED (`VERIFIED`)** | Let's Encrypt `YE2` → `ISRG Root X1`, `TLSv1.3`, `DNS:explicitbackend.com`, valid `82` days remaining. |
| Live HTTPS `/health` endpoint | `MISSING` | **RESOLVED (`VERIFIED`)** | `GET https://explicitbackend.com/health` returned `200 OK` (`"healthy"`), reproducible. |
| Read-only backend API contracts over HTTPS | `MISSING` | **PARTIALLY RESOLVED (`VERIFIED` for catalogue/exams/tiers/tenant headers; authenticated contracts `BLOCKED BY CREDENTIALS`)** | Direct read-only HTTPS probes confirmed Kestrel via Caddy serves documented JSON contracts. |
