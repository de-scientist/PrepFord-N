# PREPFORD-N — PHASE N.4 DEFECT REGISTER

**Date:** 2026-12-21

| ID | Severity | Area | Description | Resolution / Status |
|---|---|---|---|---|
| **N4-DEF-01** | High | Backend Catalogue (PN/RN Isolation) | `fetchBackendPathwayExams` in `src/lib/learner/backendAssessments.ts` called `fetchtype=absolute&pathway=...`, while `exam/route.ts` `fetchtype=absolute` did not filter by `pathway`, allowing RN and PN exams to mix. | **FIXED** — Updated `fetchBackendPathwayExams` to call `fetchtype=distinct&identifier=${pathway}` with pagination, and added `pathway` filtering to `exam/route.ts` `fetchtype=absolute`. |
| **N4-DEF-02** | High | Exam Workspace Control Flow | `CatWorkspace.tsx` and `RatWorkspace.tsx` nested `if (backendExams !== null)` inside `if (loading)` and `if (providerError)`, causing `LoadingCardSkeleton` and `ErrorState` to be bypassed on retry/error and falling through to simulated runner when `backendExams !== null`. | **FIXED** — Moved `if (backendExams !== null)` after `loading` and `providerError` guards in both files. |
| **N4-DEF-03** | High | PN Live Exam Routing | `src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/partials/StickyFooter.tsx` had `VISTA_STRATA_PANEL = "nalex-pn"` instead of `"nclex-pn"`. | **FIXED** — Corrected to `"nclex-pn"`. |
| **N4-DEF-04** | Medium | Backend Subjects Integrity | `LiveBackendProvider.listSubjects` and `listCourses` used `fetchtype=relative` without pagination or `fetchtype=distinct` pathway scoping. | **FIXED** — Switched to `fetchtype=distinct&identifier=${resolvedPathway}` with pagination and added `isAllowedNclexIdentifier` check on `subject/route.ts` `fetchtype=relative`. |
| **N4-DEF-05** | Medium | UI / Navigation | Floating `ScrollToTopButton` rendered across web and dashboard layouts. | **FIXED** — Removed from all 8 layout/shell files. |
| **N4-DEF-06** | Medium | Brand & Light Mode | `FrontendDashboardHub`, `AnalyticsCharts`, `StudyHubView`, `FrontendExamRunner`, `PanelThemeContext`, `ExamThemeContext`, and live exam modals used legacy `#142B4A`/indigo/pink/yellow styling instead of PrepFord N.4 palette. | **FIXED** — Applied `#0A6265`, `#193B42`, `#F1F6F4`, `#F5EDE2`, `#D6E9E3`, `#C58B43` tokens with light/dark support. |
| **F-02** | Open | Live Backend / Auth | End-to-end authenticated PN assessment lifecycle and live RN/PN catalogue counts against hosted backend remain unverified without authorized learner credentials. | **OPEN — PENDING AUTHENTICATED VERIFICATION** |
