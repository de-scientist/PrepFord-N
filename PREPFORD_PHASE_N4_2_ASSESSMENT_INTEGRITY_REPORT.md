# PREPFORD-N — PHASE N.4.2 ASSESSMENT INTEGRITY REPORT

**Date:** 2026-12-21 / 2026-12-22  
**Environment:** Repository (`C:\Users\gitau\Documents\PrepFord-N`) & Production (`https://www.prepford.com`)  
**Final Gate Status:** **PARTIAL**

---

## 1. Verified Integrity Controls (Code + Automated Tests + Unauthenticated Production)

- **Server-authoritative scoring & payload integrity (`src/lib/security/assessmentIntegrity.ts`):** `upserts/route.ts` rejects client-supplied `isCorrect`, `score`, `scoreWeight`, `totalScore`, `percentage`, `passed`, `userId`, etc.
- **Active Exam answer-key stripping (`exam/route.ts`, `question/route.ts`):** `stripAnswerKeysFromExamSession` and `stripAnswerKeysFromQuestionList` strip `correctOptionIds`, `rationale`, `explanation`, and `hint` unless the server session authorizes Tutor mode (`requireServerTutorClaim: true`) or submitted Review mode.
- **Fail-closed unauthenticated boundaries (Production):** `/api/users/user?fetchtype=current` -> `401`, invalid pathway queries -> `400`.
- **Backend timer initialization (Production RN):** Exam Mode initialized countdown from backend (`3h 20m 00s`).

## 2. Unverified / Failing Integrity Areas

- **Active Exam question delivery (`N42-DEF-03`):** On `Free Access` RN account, Exam Mode returned `0 Questions` (`Neither Sections Nor Questions Are Available`), blocking live verification of answer persistence, submission idempotency, timeout expiry, and backend scoring.
- **Cross-pathway isolation (`N42-DEF-02`):** Production RN `absolute/overview` and `cat/rat/standalone` views leaked PN items (partially remediated locally in `exam/route.ts` and `backendAssessments.ts`, uncommitted).
