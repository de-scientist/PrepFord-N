# PREPFORD — PHASE N.4.9 FREE ACCESS FRONTEND GUARD REPORT

**Date:** 2026-12-23  
**Limit:** `FREE_ACCESS_QUESTION_LIMIT = 10`  
**Storage Strategy:** `prepford_free_access_v1:{pathway}:{learnerKey}`

## 1. Implementation & Hardening
- **`src/lib/learner/freeAccessEntitlement.ts`:**
  - `normalizeLearnerKey` scopes allowances by `guidId`, `id`, and now `email` (`email_<lowercase>`) before falling back to `guest`, preventing authenticated accounts without `guidId`/`id` from sharing a guest bucket.
  - `recordFreeAccessQuestionAttempt` consumes allowance idempotently per `examGuidId:questionId`, only on saved submission events, never on mount/reload/rerender.
  - Corrupted or invalid `localStorage` JSON safely recovers to 0 used / 10 remaining.
  - `NCLEX_RN` and `NCLEX_PN` allowances remain completely independent.
  - `capFreeAccessQuestions` and `evaluateFreeAccessExamState` bypass Free Access limits for subscribed learners (`hasFullAccess: true`).
- **`src/components/assessments/usePathwayFreeAccessExam.ts`:**
  - Integrated across all 16 RN and PN live exam layouts (`atlas`, `cascade`, `classic`, `generic`, `glacial`, `orbit`, `pulse`, `zen` × 2 pathways).
  - Updated `user` prop type to include `email` for learner-key normalization.
- **`src/components/assessments/FreeAccessStatusBanner.tsx` & `useExamAccessGuard.tsx`:**
  - Displays questions remaining, questions used, and pathway-specific upgrade CTAs (`/dashboards/nclex-rn/vista/subscriptions/items` and `/dashboards/nclex-pn/vista/subscriptions/items`).
  - `useExamAccessGuard` clarifies exhausted 10-question messaging when prompting to subscribe.

## 2. Security Limitation Disclosure
- Without backend `freeAllowance` enforcement on `explicitbackend.com`, this 10-question guard is a **PrepFord frontend UX boundary** (not tamper-proof server-side enforcement).

## 3. Verification Status
- **Implemented & Automated-Test Verified:** `N49-FREE-01` (`tests/phase-n4-9-integration.test.ts`), `N44-FREE-01..04`, `N44-UI-01`.
- **Live Authenticated 10-Question Browser Walkthrough:** **BLOCKED** (authorized test credentials unavailable).
