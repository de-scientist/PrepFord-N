# PREPFORD — PHASE N.4.5.2 ROUTE AND DEPENDENCY MAP

**Date:** 2026-12-22  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`

---

## 1. Authoritative Route & Component Dependency Graph

- `/dashboards/nclex-rn` (`src/app/dashboards/nclex-rn/layout.tsx`, `page.tsx`):
  - Renders `DashboardPreloader` -> `PrepFordAiProvider(NCLEX_RN)` -> `DashboardSidebarProvider` -> `PrepFordWorkspaceNav` + `PrepFordDashboardSidebar` + `FrontendDashboardHub(NCLEX_RN)` + `nclex-rn/includes/footer/Footer` + `PrepFordAiDrawer`.
- `/dashboards/nclex-pn` (`src/app/dashboards/nclex-pn/layout.tsx`, `page.tsx`):
  - Renders `DashboardPreloader` -> `PrepFordAiProvider(NCLEX_PN)` -> `DashboardSidebarProvider` -> `PrepFordWorkspaceNav` + `PrepFordDashboardSidebar` + `FrontendDashboardHub(NCLEX_PN)` + `nclex-pn/includes/footer/Footer` + `PrepFordAiDrawer`.
- `/dashboards/nclex-{rn,pn}/vista/assessment/{cat,rat,standalone}`:
  - Uses `CatWorkspace`, `RatWorkspace`, `StandAloneWorkspace` -> `BackendAssessmentCatalog` (with `useExamAccessGuard`) and `FrontendExamRunner` (dev simulated mode).
- `/web/nclex-{rn,pn}/vista/exam/{atlas,cascade,classic,generic,glacial,orbit,pulse,zen}`:
  - Uses `LiveStrataExamProvider` -> `LiveExamActionProvider` -> `QuestionTypes.render` -> `QuestionToolbar` + `usePathwayFreeAccessExam`.
- `src/middleware.ts`:
  - Enforces `isExcludedNonNclexPath` (`404` rewrite for `ati-teas`, `hesi-a2`, `lpn-nursing`, `rn-nursing`, `admin`, etc.).
