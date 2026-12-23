# PREPFORD-N — PHASE N.4.4 CATALOGUE VISIBILITY REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements`

---

## 1. Catalogue Discovery Without Subscription Wall

- Subject catalogues (`distinct/overview`, `absolute/overview`, `absolute/outline` for RN & PN) remain 100% browsable without an active subscription.
- Exam catalogues (`distinct/overview`, `absolute/overview`, `absolute/outline`, and `BackendAssessmentCatalog` used by CAT, RAT, and StandAlone) display all backend-returned pathway exams to free learners.
- Search (`SearchBar`), sorting, year/season filters, and pagination remain available without a subscription.
- Free learners with remaining allowance can launch exams directly from `BackendAssessmentCatalog` and `distinct/overview`; once exhausted, `useExamAccessGuard` presents the pathway-scoped subscription upgrade modal.

## 2. Verification Status

- **Implemented:** Yes.
- **Automated-test verified:** Yes (`tests/phase-n4-3-free-access.test.ts`, `tests/phase-n4-4-free-access.test.ts`).
- **Locally browser verified:** Pending local browser check.
- **Authenticated browser verified:** **Blocked** (requires live learner login).
