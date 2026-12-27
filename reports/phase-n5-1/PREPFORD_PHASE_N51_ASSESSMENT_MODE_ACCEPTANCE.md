# PREPFORD PHASE N.5.1 — ASSESSMENT MODE ACCEPTANCE

**Date:** 2026-12-27  
**Source Inspected:** `src/lib/learner/assessmentModes.ts`  
**Classification:** **PARTIAL (AUTOMATED VERIFIED; LIVE AUTHENTICATED SESSION BLOCKED)**

---

## 1. Mode Compatibility Matrix (Observed in `src/lib/learner/assessmentModes.ts`)

| Assessment Kind | Exam Mode | Tutor Mode | Review Mode |
|---|---|---|---|
| `standalone` (StandAlone Practice) | **Supported** (`available: true`) — timed exam conditions, rationales withheld until submission | **Supported** (`available: true`) — guided practice with immediate rationales | **Attempt-Gated** (`available: Boolean(hasCompletedAttempt)`) — unlocks post-assessment without countdown |
| `rat` (Readiness Assessment Test) | **Supported** (`available: true`) — timed readiness simulation | **Disabled** (`available: false`) — `"RAT requires formal Exam Mode to compute an unbiased readiness tier."` | **Attempt-Gated** (`available: Boolean(hasCompletedAttempt)`) |
| `cat` (Computer Adaptive Test) | **Supported** (`available: true`) — forward-only adaptive delivery | **Disabled** (`available: false`) — `"CAT uses forward-only adaptive difficulty calibration without mid-exam hints."` | **Attempt-Gated** (`available: Boolean(hasCompletedAttempt)`) |
| `generic` (Strata / Generic Examinations) | **Supported** (`available: true`) | **Supported** (`available: true`) | **Attempt-Gated** (`available: Boolean(hasCompletedAttempt)`) |

- Mode normalization (`normalizeAssessmentMode`) maps `"review"` -> `"Review"`, `"tutor"` / `"practice"` -> `"Tutor"`, and defaults to `"Exam"`.

## 2. Verification Status

- **Automated Verified:** `npm test` (290/290 passed, including Phase N.5 assessment mode and exam navbar tests and all 16 RN/PN exam layout tests).
- **Local Production Verified:** `npm run build` generated all 16 RN/PN exam layout routes (`/web/nclex-rn/vista/exam/*` and `/web/nclex-pn/vista/exam/*` across `atlas`, `cascade`, `classic`, `generic`, `glacial`, `orbit`, `pulse`, `zen`); `RN-CAT-01` and `PN-PARITY-01` verified CAT, RAT, and StandAlone launchers on `http://127.0.0.1:3099`.
- **Authenticated Production Verified:** **Externally Blocked** (`qa:auth` blocked on missing QA identities).
