# PREPFORD-N — PHASE G AUTHENTICATED RN ACCEPTANCE REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Verification Date (UTC):** `2026-12-02`
- **Check ID / Gate:** `AUTH-RN-01` / `G-03` — Authenticated NCLEX-RN Learner Journey
- **Owners:** QA / Product Owner + Infrastructure Owner
- **Status:** **BLOCKED / UNEXECUTED**

---

## 1. Test Account & Environment Availability

| Requirement | Status | Observed State (Zero Credentials Recorded) |
|---|---|---|
| `PREPFORD_QA_RN_EMAIL` | **NOT SUPPLIED** | Absent from shell environment and `.env.local` (`.env.example` holds placeholder `<optional-rn-test-account-email>` only). |
| `PREPFORD_QA_RN_PASSWORD` | **NOT SUPPLIED** | Absent from shell environment and `.env.local`. |
| `PREPFORD_QA_BASE_URL` | **LOCAL ONLY** | Executed local production server at `http://127.0.0.1:3099`. |
| Production-Compliant HTTPS Backend (`G-01`) | **OPEN / BLOCKING** | `.env.local` still points to `http://108.61.9.189:8008`; `NODE_ENV=production` actively blocks plain HTTP backend calls (`phaseDHttpsGuard500=177`). |
| Test Account Class | **Non-Production NCLEX-RN Learner Account** | **Not provisioned / not supplied.** |

---

## 2. Authenticated RN Journey Verification Matrix (`AUTH-RN-01`)

| Step # | Required RN Journey Step | Authenticated Live Status | Unauthenticated / Local Automated Baseline Evidence |
|---|---|---|---|
| 1 | Open configured application | **UNEXECUTED (Auth)** | Local production server verified at `http://127.0.0.1:3099`. |
| 2 | Authenticate successfully | **UNEXECUTED** | Blocked by missing `PREPFORD_QA_RN_EMAIL` / `PREPFORD_QA_RN_PASSWORD` and open `G-01` HTTPS dependency. |
| 3 | Verify authenticated learner identity | **UNEXECUTED** | Blocked. |
| 4 | Open `/dashboards/nclex-rn` | **UNEXECUTED (Auth)** | Unauthenticated page render verified (`RN-DASH-01`: HTTP 200, security headers enforced). |
| 5 | Confirm canonical `NCLEX_RN` pathway | **UNEXECUTED (Auth)** | `[data-pathway="NCLEX_RN"]` verified in unauthenticated browser QA (`RN-DASH-01`). |
| 6 | Verify live dashboard data | **UNEXECUTED** | Blocked (`RN-DASH-02` verified honest `"No Readiness Data Yet"` / `"Not yet assessed"` state when unauthenticated). |
| 7 | Verify RN Client-Needs categories | **UNEXECUTED (Auth)** | `Management of Care` (MOC) & `Pharmacological and Parenteral Therapies` (PHA) verified in unauthenticated browser QA (`RN-DASH-01`) and unit test `DASH-01`. |
| 8 | Verify six-step NCJMM framework | **UNEXECUTED (Auth)** | `Recognize Cues` (6-step NCJMM) verified in unauthenticated browser QA (`RN-DASH-01`) and unit test `DASH-01`. |
| 9 | Verify readiness states (live learner) | **UNEXECUTED** | Unit test `DASH-02` verified missing-data vs. `0%` separation; live learner scores unexecuted. |
| 10 | Verify recent activity | **UNEXECUTED** | Blocked. |
| 11 | Verify weak-area recommendations | **UNEXECUTED (Auth)** | `RN-WEAK-01` verified accessible `NCLEX-RN Weak Subjects` dialog open/close; live learner recommendations unexecuted. |
| 12 | Open examination history | **UNEXECUTED** | Blocked. |
| 13 | Open absolute progress | **UNEXECUTED** | Blocked. |
| 14 | Open relative progress | **UNEXECUTED** | Blocked. |
| 15 | Open DIY Custom Test builder | **UNEXECUTED** | Blocked (`BFF-DIY-01` verified unauthenticated `POST` rejected with `HTTP 401`). |
| 16 | Verify valid and invalid DIY configuration | **UNEXECUTED (Live)** | Parameter bounds and mode validation verified in unit test `LAUNCH-01`; live browser flow unexecuted. |
| 17 | Verify subscription gate behavior | **UNEXECUTED** | See `PREPFORD_N_PHASE_G_SUBSCRIPTION_ACCEPTANCE_REPORT.md` (`G-05`, `G-06`). |
| 18 | Open RN Study Hub | **UNEXECUTED (Auth)** | `NCLEX-RN-HUB-01` verified curated guides & honest unauthenticated Protected Documents tab. |
| 19 | Open an authorized document | **UNEXECUTED** | Blocked (`BFF-DOC-01` verified unauthenticated GET rejected with `HTTP 401`). |
| 20 | Verify document viewer behavior | **UNEXECUTED (Live)** | Focus management verified in unit test `DEF-F-09`; live protected document rendering unexecuted. |
| 21–24 | Open RN flashcards, reveal answer, submit rating, verify session-only persistence disclosure | **UNEXECUTED (Auth)** | `NCLEX-RN-FC-01` verified reveal-before-rate, `Reviewed: 1`, `In-Session SM-2 Mode`, and `Session-only until backend persistence is enabled` in unauthenticated browser QA; authenticated round trip unexecuted. |
| 25–27 | Navigate back to dashboard, refresh session continuity, sign out and verify access restrictions | **UNEXECUTED** | Blocked. |

---

## 3. Browser QA Runner Evidence

- **Command:** `$env:PREPFORD_QA_BASE_URL="http://127.0.0.1:3099"; npm run qa:browser`
- **Observed Output for `AUTH-RN-01`:** `[SKIP] AUTH-RN-01: Authenticated live NCLEX-RN learner journey — PREPFORD_QA_RN_EMAIL / PREPFORD_QA_RN_PASSWORD not supplied in environment`
- **Machine-Readable Artifact:** `.tmp-qa/browser-qa-results.json`

---

## 4. Gate Decision

- **Gate `G-03` Classification:** **BLOCKED**
- **Release Impact:** **Blocks production release approval.** Cannot be marked `PASS` until an authorized non-production NCLEX-RN learner account is executed end-to-end against a verified HTTPS backend (`G-01`).
