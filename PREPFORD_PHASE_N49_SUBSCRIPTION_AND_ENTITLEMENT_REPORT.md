# PREPFORD — PHASE N.4.9 SUBSCRIPTION AND ENTITLEMENT REPORT

**Date:** 2026-12-23

## 1. Subscription & Access Guard Behaviour
- `src/app/api/nexus/dominion/subscription/item/route.ts`: Validates `parentTableName` (`program`), enforces `NCLEX-RN` / `NCLEX-PN` allowlist, filters non-NCLEX items, uses `fetchWithBackendRetry`, and maps transport failure to `503`.
- `src/app/api/nexus/dominion/subscription/package/route.ts`: Enforces `verifyLearnerSession`, learner ownership matching (`matchRecordOwner`, `systemUserEntryMatchesLearner`), strict RN/PN pathway isolation, defaults `parentTableName=program`, uses `fetchWithBackendRetry` on `GET`, and maps transport failure to `503`.
- `src/components/common/dashboards/modals/useExamAccessGuard.tsx`:
  - Skips unauthenticated `/api/nexus/dominion/subscription/package` calls (`enabled: !loading && Boolean(user)`).
  - Separates RN and PN subscription checks via `programs` segment matching.
  - Allows Free Access attempts while `remaining > 0`, and prompts pathway-specific subscription upgrade when exhausted.
  - Preserves `next` return URLs on login prompts.

## 2. Verification Status
- **Implemented & Automated-Test Verified:** `N49-BE-02`, `N49-SUB-01`, `Decision C`, `Gate B`.
- **Authenticated Subscribed Acceptance:** **BLOCKED** (authorized RN/PN subscribed credentials unavailable).
