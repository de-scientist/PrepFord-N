# PREPFORD PHASE N.4.14 — BASELINE AND BROWSER QA AUDIT

**Phase:** N.4.14 — Browser QA Reliability Remediation, Dashboard Acceptance Stabilization & Authenticated Test Execution Readiness  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Feature Branch:** `feature/phase-n414-browser-qa-stabilization`

---

## 1. Git Baseline Audit

| Reference | Observed SHA | Notes |
|---|---|---|
| Prompt Expected Baseline | `2abdc077de7a739395d5a84d68f9ed7b3c54016d` | Phase N.4.13 merge commit (ancestor of `main`) |
| `main` | `0c2075eb383858134ce028273fa2afbc6937a0f8` | `release(n5): merge feature/phase-n5-learning-experience-evolution into main` |
| `origin/main` | `0c2075eb383858134ce028273fa2afbc6937a0f8` | Synchronized with local `main` |
| `upstream/main` | `b8385d4796c9bec35ac8c9b05606d8163b9f32c1` | 12 commits behind `main` |

- `main` and `origin/main` already contained Phase N.4.13 (`2abdc077`) plus Phase N.5 (`0c2075eb`). Per repository safeguards, no `git reset --hard` was used; `feature/phase-n414-browser-qa-stabilization` was fast-forwarded from `2abdc077` to `0c2075eb` and checked out cleanly.
- Pre-existing untracked `reports/phase-n4-12/` was preserved untouched.
- Pre-existing working tree changes (`package.json` `qa:matrix` script, `tests/qa/public-matrix.spec.ts`, `tests/qa/authenticated-acceptance.spec.ts` history route update, and initial `tests/browser-qa.spec.ts` failure classification scaffolding) were preserved and completed.

---

## 2. Initial Browser QA Reproduction (`http://127.0.0.1:3099`)

Command executed against local production server (`npx next start -H 127.0.0.1 -p 3099`):

```powershell
$env:PREPFORD_QA_BASE_URL="http://127.0.0.1:3099"; npm run qa:browser
```

**Initial Result (Exit Code 1):**
- `SEC-HDR-01` + 6 `BFF-*` checks: **7/7 PASS**
- `RN-DASH-01`: **FAIL** (`[TEST_ASSERTION_FAILURE]` — `Missing expected RN clinical markers or detected PN leakage`)
- `RN-DASH-02`: **PASS**
- `RN-CAT-01`: **PASS**
- `RN-WEAK-01`: **PASS**
- `PN-DASH-01`: **FAIL** (`[TEST_ASSERTION_FAILURE]` — `Missing expected PN clinical markers or detected RN leakage`)
- `PN-PARITY-01`: **PASS**
- `NCLEX-RN-HUB-01`: **TIMED OUT (Unhandled `TimeoutError`)** — `page.waitForSelector('[data-pathway="NCLEX_RN"]', { timeout: 15000 })` at `tests/browser-qa.spec.ts:448` aborted the runner before Flashcards, Responsive Viewports, Identity Readiness, and `RUNTIME-01` could execute.

---

## 3. Initial Public Matrix Reproduction (`http://127.0.0.1:3099`)

```powershell
$env:PREPFORD_QA_BASE_URL="http://127.0.0.1:3099"; npm run qa:matrix
```

**Initial Result (Exit Code 1):** `Total: 56 | Passed: 29 | Failed: 27`
- `/auth/login` failed 8/8 checks due to `canonical=false` (`isPublicMarketing` treated `/auth/*` as a marketing route requiring `<link rel="canonical">`).
- `/`, `/nclex-rn`, `/nclex-pn`, and `/dashboards/nclex-pn` reported `brokenImgs=1..5` because `domcontentloaded` completed before below-the-fold `loading="lazy"` images were scrolled into view and loaded.
