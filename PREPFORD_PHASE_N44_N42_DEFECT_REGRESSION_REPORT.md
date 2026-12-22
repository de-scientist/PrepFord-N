# PREPFORD-N — PHASE N.4.4 N.4.2 DEFECT REGRESSION REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements`

---

## Defect Re-Audit Matrix

| Defect ID | Summary | Phase N.4.4 Verification & Hardening | Status |
|---|---|---|---|
| **N42-DEF-01** | Missing pathway identifiers on distinct/overview requests | Verified `NCLEX_RN_CONFIG` / `NCLEX_PN_CONFIG` defaults on `distinct/overview`, `absolute/overview`, `subject/route.ts`, `exam/route.ts` | **Implemented / Automated-test verified** |
| **N42-DEF-02** | RN/PN catalogue leakage | Hardened `exam/route.ts` `nominal` fetch + `useNominalStrataExams`, `useAbsoluteStrataExams`, `useAbsoluteStrataSubjects` with `filterNclexCatalogueRecords` and `reconcileFilteredPagination`. Backend DB source tagging remains a backend-owner dependency. | **Implemented / Automated-test verified (Backend tagging: Blocked)** |
| **N42-DEF-03** | Free Access Exam showing zero questions | `evaluateFreeAccessExamState` now distinguishes `empty_exam` (backend returned 0 questions) from `free_access_exhausted` (10-question allowance used), and `FreeAccessExhaustedCard` renders accurate non-misleading copy without fabricating questions. | **Implemented / Automated-test verified** |
| **N42-DEF-04** | Incorrect subscription guard | `useExamAccessGuard.tsx` validates `Active` status, `Paid`/`Yes`, `validFrom`/`validUntil`, `userId`/`userGuidId`, defers on `subscriptionLoading`, and allows Free Access launch when `remaining > 0`. | **Implemented** |
| **N42-DEF-05** | Reports interface (`totalPages`, nested `<main>`, `VISTA_QUOTES`, mobile clearance) | Verified `result/route.ts` (`totalPages: 1` when `totalUsers === 0`) and RN/PN `reports/absolute/page.tsx` (no nested `<main>`, no `VISTA_QUOTES`, pagination gated on `myAttempts.length > 0 && totalPages > 1`). | **Implemented / Automated-test verified** |
