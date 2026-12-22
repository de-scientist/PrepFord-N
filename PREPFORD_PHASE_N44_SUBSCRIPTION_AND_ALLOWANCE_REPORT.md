# PREPFORD-N — PHASE N.4.4 SUBSCRIPTION AND ALLOWANCE REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements`

---

## 1. Subscription Precedence

1. **Subscribed & entitled learner (`hasFullAccess === true`):** Full assessment access, no 10-question cap.
2. **Subscription loading (`subscriptionLoading === true`):** `evaluateFreeAccessExamState` returns `"subscription_loading"` and `useExamAccessGuard` defers gating decisions so subscribed learners are never prematurely classified as free.
3. **Subscription lookup failure (`error !== null`):** Fails closed on paid access (never falsely grants subscription) while keeping catalogue discovery intact.
4. **Authenticated free learner:** Applies the 10-question pathway-scoped allowance (backend `freeAllowance` authoritative when present, reconciled with `prepford_free_access_v1:{pathway}:{learnerKey}` when absent).
5. **Unauthenticated learner:** Preserves existing login/verification prompts and curated `targetQuestions` guest behaviour.

## 2. Pathway Isolation in Subscriptions

- `useExamAccessGuard` (`src/components/common/dashboards/modals/useExamAccessGuard.tsx`) now validates `subscriptionStatus === "Active"`, `subscriptionHasPaid` (`Paid`/`Yes`), `validFrom`/`validUntil` date bounds, and `userId`/`userGuidId` ownership.
- RN subscriptions never authorize PN access and vice versa; subscription CTAs route strictly to `/dashboards/{nclex-rn|nclex-pn}/vista/subscriptions/items`.

## 3. Verification Status

- **Implemented:** Yes.
- **Automated-test verified:** Yes (`N44-FREE-01` through `N44-FREE-04`).
- **Backend-contract verified:** Uses existing `useDiscreteDominionSubscriptionPackages` DTO fields only; no new backend fields invented.
- **Authenticated browser verified:** **Blocked** (no live test credentials).
