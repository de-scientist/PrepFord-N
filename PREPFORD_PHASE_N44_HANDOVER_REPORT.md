# PREPFORD-N — PHASE N.4.4 HANDOVER REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements` (from `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)  
**Release Status:** **UNCOMMITTED / NOT PUSHED / NOT DEPLOYED**

---

## 1. Executive Summary

Phase N.4.4 is **frontend implementation complete** with all N.4.3 changes and reports preserved:
1. **Free Access Allowance & Persistence:** Added pathway- and learner-scoped client allowance tracking (`prepford_free_access_v1:{pathway}:{learnerKey}`) in `src/lib/learner/freeAccessEntitlement.ts`, idempotent per-question submission recording via `usePathwayFreeAccessExam`, and authoritative reconciliation with backend `freeAllowance` when present.
2. **Full 16-Layout & Workspace Coverage:** Integrated `usePathwayFreeAccessExam`, `FreeAccessBanner`, and `FreeAccessExhaustedCard` across all 8 RN and 8 PN live exam layouts (`generic`, `atlas`, `cascade`, `classic`, `glacial`, `orbit`, `pulse`, `zen`) and updated `BackendAssessmentCatalog` + `useExamAccessGuard` so free learners can browse all exams and launch assessments while allowance remains.
3. **Subscription Precedence & N42-DEF-03 Fix:** Added `loading` and `error` to `useDiscreteDominionSubscriptionPackages`, deferred free classification while subscriptions load, and separated `empty_exam` (0 backend questions) from `free_access_exhausted`.
4. **RN/PN Pathway Isolation:** Hardened `exam/route.ts` `fetchtype=nominal` and `useNominalStrataExams` / `useAbsoluteStrataExams` / `useAbsoluteStrataSubjects` with `filterNclexCatalogueRecords` and `reconcileFilteredPagination`.
5. **Accessibility / Landmark Fix:** Removed nested `<main>` landmarks on RN/PN `subjects/distinct/overview` and `exams/distinct/overview` pages and added `dark:bg-slate-950` support.

## 2. Remaining Limitations & Blocked Gates

- **Client-side allowance limitation:** Without `.NET Castoline` backend `freeAllowance` persistence, frontend `localStorage` enforcement is not tamper-proof or cross-device authoritative.
- **Backend source-tagging limitation:** Records mis-tagged in the backend database without opposite-pathway labels cannot be distinguished client-side.
- **Blocked gates:** Authenticated RN/PN Free & Subscribed lifecycles, live Exam/Review/Tutor mode E2E, and **F-02** PN lifecycle acceptance require authorized test accounts and backend deployment.

## 3. Recommended Next Action

1. Review the uncommitted diff on `feature/phase-n43-free-access-entitlements` and stage/commit intentionally (never using `git add .` or modifying `.env*`).
2. Coordinate with the `.NET Castoline` backend owner to expose learner/pathway-scoped `freeAllowance` persistence and verify database source tagging for `NCLEX_RN` vs `NCLEX_PN`.
3. Execute authenticated browser acceptance for RN/PN Free Access, RN/PN Subscribed Access, and **F-02** using authorized test accounts.
