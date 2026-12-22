# PREPFORD — PHASE N.4.5.2 FREE ACCESS REGRESSION REPORT

**Date:** 2026-12-22  
**Files:** `src/lib/learner/freeAccessEntitlement.ts`, `src/components/assessments/usePathwayFreeAccessExam.ts`, all 16 RN/PN exam layout `page.tsx` files

---

## 1. Remediations & Regression Coverage

- **`N452-DEF-08` Fixed:** `capFreeAccessQuestions` now accepts `alreadyAnsweredInExamCount` (supplied by `usePathwayFreeAccessExam.ts` from saved `answers`), preventing visible exam pagination from shrinking `10 -> 9 -> 8` as questions are answered mid-session.
- **`N452-DEF-01` Fixed:** All 16 RN/PN exam layout pages now set `accessLocked` using `(restrictedFlat.length < rawFlat.length || freeAccessState.status === "free_access_exhausted")`, so 5-question exams (and any non-truncated exam within remaining allowance) show `Submit` instead of `Subscribe`.
- **Automated Tests:** `N452-FREE-01` in `tests/phase-n4-5-2-parity-and-cleanup.test.ts` + `tests/phase-n4-3-free-access.test.ts` + `tests/phase-n4-4-free-access.test.ts` all pass.
- **Limitation:** Client `prepford_free_access_v1` storage is not server-side enforcement; backend enforcement remains dependent on `.NET Castoline`.
