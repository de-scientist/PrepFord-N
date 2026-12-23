# PREPFORD-N — PHASE N.4.3 FINAL GATE REGISTER

**Date:** 2026-12-22  
**Environment:** Local Repository & Local Production Build (`feature/phase-n43-free-access-entitlements`, base `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)

---

| Gate | Acceptance Requirement | Status | Notes |
|---|---|---|---|
| Free catalogue access | All available subjects and exams visible to unsubscribed learners | **PASS** | Verified in code/tests and N.4.2; no subscription filter on catalogue discovery |
| 10-question allowance | Backend-authoritative 10-question limit | **PARTIAL** | Frontend/BFF cap (`FREE_ACCESS_QUESTION_LIMIT = 10`) implemented; `.NET Castoline` backend allowance counter contract is **Missing** |
| Allowance persistence | Cannot reset through refresh, logout or navigation | **BLOCKED** | Requires `.NET Castoline` backend persistence (`freeAllowance` endpoint/DTO) |
| Exhaustion handling | Correct upgrade prompt and enforced restriction | **PASS (Local)** | `FreeAccessExhaustedCard` & `AccessLimitCard` implemented and unit-tested |
| Subscribed entitlements | Correct backend-confirmed access | **PASS (Local)** | Active/Paid/window/user-scoped checks enforced |
| RN pathway isolation | No PN data leakage | **PASS (BFF/UI)** | `distinct` + `absolute` + `subject/route.ts` + `exam/route.ts` + `backendAssessments.ts` |
| PN pathway isolation | No RN data leakage | **PASS (BFF/UI)** | `distinct` + `absolute` + `subject/route.ts` + `exam/route.ts` + `backendAssessments.ts` |
| N42-DEF-01 | Distinct catalogue identifiers corrected | **PASS** | Verified on RN & PN `distinct/overview` |
| N42-DEF-02 | Backend ownership and frontend pathway scoping corrected | **PARTIAL** | BFF & UI pathway scoping closed; backend DB source tagging requires backend-owner fix |
| N42-DEF-03 | Free Access returns authorized questions rather than a misleading empty exam | **PARTIAL** | UI renders `FreeAccessExhaustedCard` instead of blank box; backend free-tier question provisioning required |
| N42-DEF-04 | CAT entitlement and navigation correct | **PASS** | Verified `useExamAccessGuard.tsx` |
| N42-DEF-05 | Reports page corrected | **PASS** | `result/route.ts` `totalPages` reconciled; nested `<main>`, `VISTA_QUOTES`, and false pagination removed |
| RN Free Access | Complete 10-question browser acceptance | **BLOCKED** | Requires live RN Free Access account + backend allowance contract |
| PN Free Access | Complete 10-question browser acceptance | **BLOCKED** | Requires live PN Free Access account + backend allowance contract |
| RN subscribed lifecycle | Complete supported assessment lifecycle | **BLOCKED** | Requires authorized subscribed RN test account |
| PN subscribed lifecycle | Complete supported assessment lifecycle | **BLOCKED** | Requires authorized subscribed PN test account |
| F-02 | Complete independent PN acceptance | **BLOCKED** | Remains OPEN until independent PN acceptance passes |
| Assessment integrity | Timer, persistence, submission, scoring and restrictions verified | **PARTIAL** | Code/tests verified; live end-to-end submission blocked on subscribed accounts |
| Regression | Full automated and browser checks pass | **PASS** | `231/231` tests, `tsc`, `lint`, `488/488` build, local Playwright 10-route & 4-viewport checks pass |
