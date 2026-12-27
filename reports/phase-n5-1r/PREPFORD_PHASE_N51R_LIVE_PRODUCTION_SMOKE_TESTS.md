# PrepFord Phase N.5.1-R — Live Production Smoke Tests

**Phase:** N.5.1-R  
**Target Domain:** `https://www.prepford.com`  
**Status:** **FAILED / STALE DEPLOYMENT** (Public production is serving a pre-N.5 release, not `23bb413c252f3f47728207c8683182aaff05f1fd`)

---

## 1. Phase N.5 Route Matrix (10 Pathway/Feature Combinations)

Direct HTTP GET probes against `https://www.prepford.com` returned **HTTP 404** for all 10 Phase N.5 routes:

| Feature | RN Route & Result | PN Route & Result | Live Production Status |
|---|---|---|---|
| Cheat Sheets | `/dashboards/nclex-rn/vista/study/cheat-sheets` → **HTTP 404** | `/dashboards/nclex-pn/vista/study/cheat-sheets` → **HTTP 404** | FAIL (Not deployed) |
| Study Schedule | `/dashboards/nclex-rn/vista/study/schedule` → **HTTP 404** | `/dashboards/nclex-pn/vista/study/schedule` → **HTTP 404** | FAIL (Not deployed) |
| Question of the Day | `/dashboards/nclex-rn/vista/study/question-of-the-day` → **HTTP 404** | `/dashboards/nclex-pn/vista/study/question-of-the-day` → **HTTP 404** | FAIL (Not deployed) |
| Case Studies | `/dashboards/nclex-rn/vista/study/case-studies` → **HTTP 404** | `/dashboards/nclex-pn/vista/study/case-studies` → **HTTP 404** | FAIL (Not deployed) |
| Study by Question Type | `/dashboards/nclex-rn/vista/study/question-types` → **HTTP 404** | `/dashboards/nclex-pn/vista/study/question-types` → **HTTP 404** | FAIL (Not deployed) |

- **Implemented & Automated verified:** `N5-ROUTES-01` in `npm test` (290/290 passed) confirms all 10 route directories exist under `src/app/dashboards/nclex-{rn,pn}/vista/study/` in commit `23bb413c252f3f47728207c8683182aaff05f1fd`.
- **Live public production verified:** **FAIL** — all 10 routes return `404` on `https://www.prepford.com` because Vercel production has not deployed `23bb413c252f3f47728207c8683182aaff05f1fd`.

---

## 2. Existing Core Routes (Live Production)

| Area | Live Production Observation | Status |
|---|---|---|
| `/` (Homepage) | HTTP 200 | PASS (pre-N.5 build) |
| `/nclex-rn` & `/nclex-pn` | HTTP 200; `NCLEX-RN-HUB-01` & `NCLEX-PN-HUB-01` passed in `qa:browser` | PASS |
| `/dashboards/nclex-rn` | HTTP 200, `h1="Welcome back, RN Licensure Track Candidate"`; `RN-DASH-01` failed waiting for `[data-pathway="NCLEX_RN"]` (stale pre-N.5 markup) | FAIL (Stale deployment) |
| `/dashboards/nclex-pn` | HTTP 200, `h1="Welcome back, PN / VN Licensure Track Candidate"`; `PN-DASH-01` failed waiting for `[data-pathway="NCLEX_PN"]` (stale pre-N.5 markup) | FAIL (Stale deployment) |
| Flashcards (`NCLEX-RN-FC-01`, `NCLEX-PN-FC-01`) | Failed in `qa:browser` waiting for `Reveal Answer` button | FAIL (Stale deployment) |
| Authenticated Learner History / Study Workspace | Not testable on production (missing QA identities + stale deployment) | BLOCKED |

---

## 3. Exam Layouts Preservation (Source Inspection)

Inspection of `src/app/dashboards/` confirms all established RN and PN exam layout pages remain intact in source (`9` RN + `9` PN = `18` exam layout pages across `absolute/outline`, `absolute/overview`, `distinct/outline`, `distinct/overview`, `progress/absolute`, `reports/absolute`, `reports/distinct`, `reports/relative`, `results/distinct`), alongside live exam routes verified in `npm test` (`290/290` passed, including `Exam Session UX` and `Parity Check 5`). Live production verification of these layouts under N.5 remains pending Vercel deployment.
