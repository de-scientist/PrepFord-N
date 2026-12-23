# PREPFORD — PHASE N.4.5.1 FREE ACCESS REGRESSION REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements` (`abe2dd3`)

---

## 1. Regression Summary

- **10-Question Allowance & Catalogue Visibility:**
  - `src/lib/learner/freeAccessEntitlement.ts` enforces a 10-question attempted allowance scoped to `{pathway}:{learnerKey}` (`prepford_free_access_v1:{pathway}:{learnerKey}`), without hiding catalogue assessments in `BackendAssessmentCatalog.tsx`.
  - `usePathwayFreeAccessExam.ts` records consumption idempotently on answer submission (not on mount, rerender, or question view) and reconciles with backend `freeAllowance` when present.
  - `useExamAccessGuard.tsx` and `useDiscreteDominionSubscriptionPackages.tsx` preserve subscription precedence and separate `empty_exam` from `free_access_exhausted`.
- **Limitation (Documented):** Client-side `localStorage` allowance state is frontend functionality only; authoritative cross-device server-side enforcement depends on `.NET Castoline` backend `freeAllowance` support.

## 2. Verification Classification

- **Implemented:** Yes.
- **Automated-test verified:** Yes (`tests/phase-n4-3-free-access.test.ts` and `tests/phase-n4-4-free-access.test.ts` in `npm test`, 243/243).
- **Browser verified:** Partial — build and unauthenticated catalogue/exam shell verified.
- **Authenticated verified:** **BLOCKED** — live Free Access launch, 10-question exhaustion, and subscribed learner precedence require authorized RN/PN free and subscribed test accounts.
- **Backend verified:** **BLOCKED** (backend `freeAllowance` contract not yet exposed by `.NET Castoline`).
- **Production verified:** Not deployed.
- **Blocked:** Live authenticated Free Access vs Subscribed learner browser E2E.
- **Not tested:** Cross-device server-side allowance persistence.
