# PREPFORD-N — PHASE N.4.3 ENTITLEMENT AND USAGE ENFORCEMENT REPORT

**Scope:** Workstream D — Subscription Entitlements, 10-Question Allowance, and Integrity Controls  
**Date:** 2026-12-22  
**Environment:** Local Repository (`C:\Users\gitau\Documents\PrepFord-N`)  
**Branch / Base Commit:** `feature/phase-n43-free-access-entitlements` (from `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)  
**Final Status:** **PARTIAL (Frontend & BFF Enforced; Backend Cross-Exam Allowance Counter Missing)**

---

## 1. Entitlement Rules Verified

- **Active Subscription (`resolveSubscriptionAccess` & `useExamAccessGuard`):**
  - Requires `subscriptionStatus === "Active"`, `subscriptionHasPaid` in `["Paid", "Yes"]`, `validFrom <= now <= validUntil`, and user ID/GUID scoping (`isActiveUserSub`).
  - Pending, failed, expired, or other-user subscriptions never grant paid access.
- **Free Access Allowance (`src/lib/learner/freeAccessEntitlement.ts`):**
  - Maximum cap: `10` questions (`FREE_ACCESS_QUESTION_LIMIT`).
  - Consumes backend-provided `freeAllowance` fields when present (`extractBackendFreeAllowance`).
  - Never grants full-exam completion status for a partial Free Access subset (`accessLocked` shows Subscribe/Upgrade instead of full Submit).
- **Assessment Integrity (`src/app/api/nexus/strata/assessment/exam/route.ts` & `upserts/route.ts`):**
  - `stripAnswerKeysFromExamSession` strips answer keys and rationales unless server-authorized Tutor/Review applies.
  - `validateUpsertPayloadIntegrity` blocks client-supplied `isCorrect`, `score`, `scoreWeight`, `totalScore`, `percentage`, `passed`, and `userId`.

## 2. Remaining Backend Dependency

- Because the hosted `.NET Castoline` backend does not yet track a learner-scoped 10-question counter across separate exam IDs or browser sessions, cross-exam / cross-refresh server enforcement remains **BLOCKED** on the backend contract documented in `PREPFORD_PHASE_N43_BACKEND_FREE_ACCESS_CONTRACT_AUDIT.md`.
