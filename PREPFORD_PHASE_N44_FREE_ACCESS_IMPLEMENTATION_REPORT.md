# PREPFORD-N — PHASE N.4.4 FREE ACCESS IMPLEMENTATION REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements`

---

## 1. Key Changes Delivered

1. **Allowance Persistence & Reconciliation (`src/lib/learner/freeAccessEntitlement.ts`):**
   - Preserved `FREE_ACCESS_QUESTION_LIMIT = 10`, `extractBackendFreeAllowance`, `capFreeAccessQuestions`, `evaluateFreeAccessExamState`.
   - Added `subscription_loading` status to `evaluateFreeAccessExamState` so loading subscription state never prematurely classifies a learner as free.
   - Fixed `rawQuestionCount <= 0` handling so genuinely empty backend exams return `empty_exam` instead of `free_access_exhausted`.
   - Added `normalizeLearnerKey`, `getFreeAccessStorageKey`, `getFreeAccessSubscriptionHref`, `readClientFreeAllowance`, `recordFreeAccessQuestionAttempt`, and `reconcileFreeAllowance`.
2. **Shared Live-Exam Integration Hook (`src/components/assessments/usePathwayFreeAccessExam.ts`):**
   - Watches `answers` from `useLiveExamActionContext()` and records allowance consumption **only** when an answer has `savedAt` (actual backend save/submission), never on component mount, rerender, or question retrieval.
   - Idempotent per `${examGuidId}:${questionId}` key.
3. **Full 16-Layout Coverage (`nclex-rn` & `nclex-pn`):**
   - Integrated `usePathwayFreeAccessExam`, `FreeAccessBanner`, and `FreeAccessExhaustedCard` into all 8 layouts (`generic`, `atlas`, `cascade`, `classic`, `glacial`, `orbit`, `pulse`, `zen`) for both `nclex-rn` and `nclex-pn`.
4. **CAT / RAT / StandAlone Catalog (`src/components/assessments/BackendAssessmentCatalog.tsx`):**
   - Displays `FreeAccessBanner` with remaining/used counts for unsubscribed learners without hiding any catalogue exams.

## 2. Verification Status

- **Implemented:** Yes (all 16 exam layouts + CAT/RAT/StandAlone catalog + entitlement library).
- **Automated-test verified:** Yes (`tests/phase-n4-4-free-access.test.ts` + `tests/phase-n4-3-free-access.test.ts`).
- **Locally browser verified:** Pending local production-mode Playwright check.
- **Authenticated browser verified / Production verified:** **Blocked** (requires authorized RN/PN learner accounts).
