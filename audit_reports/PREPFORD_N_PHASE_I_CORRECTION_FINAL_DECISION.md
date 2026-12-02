# PREPFORD-N — PHASE I CORRECTION: FINAL RELEASE DECISION

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Decision Date (UTC):** `2026-12-02`
- **Canonical Hosted Backend Verified:** `https://explicitbackend.com`
- **Final Release Decision:** **BLOCKED**
- **Production Release Eligibility:** **NOT ELIGIBLE — MANDATORY RELEASE GATES REMAIN UNRESOLVED**

---

## 1. Decision Rationale

### What This Correction Established (Direct Observations)
1. **Canonical HTTPS/TLS Is Working and Valid:** The hosted .NET backend at `https://explicitbackend.com` resolves to `108.61.9.189` and validates cleanly under strict TLS (`rejectUnauthorized: true`) in both Node.js and the Windows OS trusted certificate store: `TLSv1.3`, `TLS_AES_128_GCM_SHA256`, Let's Encrypt `YE2` → `ISRG Root X1`, exact SAN match (`DNS:explicitbackend.com`), valid through `Feb 23 07:51:56 2027 GMT` (`82` days remaining). The earlier Phase I `EPROTO` error was an SNI artifact of probing raw IP `108.61.9.189:443` and is formally superseded.
2. **Backend Health & Read-Only Contracts Are Live Over HTTPS:** `GET https://explicitbackend.com/health` reproducibly returns `HTTP 200 OK` (`"healthy"`, `via: 1.1 Caddy`, `server: Kestrel`). Tenant header enforcement (`HTTP 400` without site headers vs `HTTP 200` with site headers), program catalogue retrieval, RN/PN exam library separation (`20` RN vs `20` PN items), RN/PN subscription item tiers (`3` RN vs `3` PN plans), login route reachability (`HTTP 405`), and unauthenticated session redirect behavior (`HTTP 302` restoration redirect) are verified over HTTPS.
3. **Application Code Is HTTPS-Ready & Locally Verified (`G-09`):** `src/lib/config/backendTransport.ts` and `src/lib/api/api/api.ts` enforce strict HTTPS in production with zero HTTP fallback, keep `SKEW_LINE_DOTNET_BASE_URL` strictly server-side, and preserve all Phase I automated test and build results (`64/64` tests, `0` TS/ESLint errors, `436/436` pages built) with zero source changes since Phase I.

### Why the Final Verdict Remains **BLOCKED**
Release requirements were not weakened. Mandatory release gates remain unresolved:
1. **`G-01` (OPEN — Blocker):** Legacy plaintext `http://108.61.9.189:8008/health` was confirmed accessible (`HTTP 200`) in Phase I, and Infrastructure Owner confirmation of port `8008` restriction has not been supplied. Additionally, `.env.local` still points to `http://108.61.9.189:8008` and verified production deployment configuration pointing to `https://explicitbackend.com` has not yet been applied/verified.
2. **`G-02` (OPEN — Blocker):** Historical log incident (`10644baf`..`345431e4`) external log-sink inventory, audit, exposure assessment, IAM containment, purge/retention evidence, revocation/rotation decisions, and signed Security Lead closure remain `MISSING`.
3. **`G-03`, `G-04`, `G-05`, `G-06` (BLOCKED) & `G-07` (UNVERIFIED):** No approved non-production RN, PN, subscribed, unsubscribed, or Learner A/B credentials were supplied (`QA_*=False`), leaving authenticated learner acceptance, `402`/`403` entitlement gating, and live 6-domain isolation unexecuted.
4. **`G-08` (POST-TLS PARTIAL / PENDING) & New Security Finding:** Live authenticated post-TLS security verification and formal Security Lead risk disposition for non-`HttpOnly` session cookies remain `MISSING`. In addition, remote probes discovered that backend `GET /api/castoline/nexus/subscription/packages/list/absolute` and `GET /api/castoline/strata/assessment/exams/results/list/absolute` return `HTTP 200` without learner session credentials, and PrepFord-N's BFF `src/app/api/nexus/dominion/subscription/package/route.ts` `GET` does not currently call `verifyLearnerSession(req)`. Also, no HSTS header was observed on `https://explicitbackend.com/health`.
5. **`G-12` & `G-13` (OPEN — Blockers):** Formal Security Lead approval (`G-12`) and Release Manager / Repository Owner authorization (`G-13`) have not been supplied.

---

## 2. Ordered Path to Unblock Release

| Step | Gate(s) | Accountable Owner(s) | Required Action |
|---:|---|---|---|
| 1 | `G-01` | Infrastructure Owner | Confirm public access to plaintext port `8008` is restricted/disabled; review HSTS header on Caddy. |
| 2 | `G-01`, `G-08` | Application Team + Backend Owner + Security Lead | Authorize and apply production env cutover (`SKEW_LINE_DOTNET_BASE_URL=https://explicitbackend.com`); address unauthenticated read exposure on `subscription/packages` & `results` (backend auth and/or BFF `verifyLearnerSession` + ownership scoping on `subscription/package/route.ts` `GET`). |
| 3 | `G-02` | Security Lead + Infrastructure Owner | Supply external log-sink audit, containment, purge/retention, and revocation/rotation evidence and sign `G-02` incident closure. |
| 4 | `G-03`–`G-07`, `G-09` | QA / Product Owner + Backend Owner + QA Automation | Supply non-production RN, PN, subscribed, unsubscribed, and Learner A/B accounts; run live HTTPS authenticated acceptance, `402`/`403` gating, 6-domain isolation, and `npm run qa:browser`. |
| 5 | `G-08`, `G-12` | Security Lead | Complete post-TLS security sign-off, record formal risk disposition for non-`HttpOnly` session cookies, and issue signed `G-12` approval. |
| 6 | `G-13` | Release Manager / Repository Owner | Issue signed `G-13` release governance authorization. |

---

## 3. Change-Control & Integrity Attestation

- **Application source files modified:** `0`
- **`.env.local` modified:** `No`
- **Previous Phase C–I reports overwritten or deleted:** `0`
- **New Phase I Correction reports created in `audit_reports/`:** `7`
- **Git staging, commits, pushes, merges, resets, or cleans:** `0`
- **Remote infrastructure, account, or payment mutations:** `0`
- **`C:\Users\gitau\Documents\PREform` status:** Untouched
