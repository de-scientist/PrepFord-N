# PREPFORD — PHASE N.4.5 SIDEBAR AND DASHBOARD INTERACTION AUDIT

**Date:** 2026-12-22  
**Workstream:** A — Fix All Learner Sidebar Links and Dashboard Buttons

---

## 1. Audited Components & Routes

- **Sidebar:** `src/components/dashboards/learner/PrepFordDashboardSidebar.tsx`
- **Navigation Config:** `src/components/dashboards/learner/dashboardNavigation.ts`
- **Dashboard Navbar:** `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx`
- **Dashboard Overview Hub:** `src/components/dashboards/learner/FrontendDashboardHub.tsx`
- **Access Guards:** `src/components/common/dashboards/modals/DashboardsAccessGate.tsx`, `src/components/common/dashboards/modals/useExamAccessGuard.tsx`

## 2. Navigation Inventory & Findings

| Control / Group | Target Route / Action | Pathway Isolation | Status |
| :--- | :--- | :--- | :--- |
| Dashboard | `/dashboards/{slug}` | RN/PN isolated | Implemented / Automated-test verified |
| RN/PN Client Needs | `/dashboards/{slug}/vista/client-needs` | RN/PN isolated | Implemented / Automated-test verified |
| Performance | `/dashboards/{slug}/vista/performance` | RN/PN isolated | Implemented / Automated-test verified |
| CAT Simulator | `/dashboards/{slug}/vista/assessment/cat` | RN/PN isolated | Implemented / Automated-test verified |
| Readiness (RAT) | `/dashboards/{slug}/vista/assessment/rat` | RN/PN isolated | Implemented / Automated-test verified |
| StandAlone Quiz | `/dashboards/{slug}/vista/assessment/standalone` | RN/PN isolated | Implemented / Automated-test verified |
| Exam Reports | `/dashboards/{slug}/vista/assessment/exams/reports/absolute` | RN/PN isolated | Implemented / Automated-test verified |
| Study Library | `/dashboards/{slug}/vista/study/hub` | RN/PN isolated | Implemented / Automated-test verified |
| Subjects | `/dashboards/{slug}/vista/learning/subjects/distinct/overview` | RN/PN isolated | Implemented / Automated-test verified |
| Flashcards | `/dashboards/{slug}/vista/study/flashcards` | RN/PN isolated | Implemented / Automated-test verified |
| Notes | `/dashboards/{slug}/vista/study/notes` | RN/PN isolated | Implemented / Automated-test verified |
| Bookmarks | `/dashboards/{slug}/vista/study/bookmarks` | RN/PN isolated | Implemented / Automated-test verified |
| Video Lectures | `/dashboards/{slug}/vista/study/videos` | RN/PN isolated | Implemented / Automated-test verified |
| PrepFord AI | `ai.openAi()` drawer action | Pathway-scoped | Implemented / Automated-test verified |
| Community | `/dashboards/{slug}/vista/community` | RN/PN isolated | Implemented / Automated-test verified |
| Message Support | `/dashboards/{slug}/vista/support` | RN/PN isolated | Implemented / Automated-test verified |
| Plans & Billing | `/dashboards/{slug}/vista/subscriptions` | RN/PN isolated | Implemented / Automated-test verified |
| Profile & Settings | `/dashboards/{slug}/vista/profile` | RN/PN isolated | Implemented / Automated-test verified |

## 3. Defects Identified

1. **Unauthenticated Sidebar Sign-In CTA (`PrepFordDashboardSidebar.tsx`):** When `resolution.status === "unresolved"`, the `"Candidate Sign In"` link pointed to `/auth/login` without preserving `?next=<currentPath>&pathway=<NCLEX_RN|NCLEX_PN>`, and `loadLearnerContext()` did not re-run on `pathname` changes.
2. **Signed-Out Navbar Account State (`PrepFordWorkspaceNav.tsx`):** When `accountUser` was `null` after session resolution, `AccountIdentityMenu` still rendered `"Learner Account"` with a `"Sign Out"` button instead of an explicit `"Sign In"` link with pathway and return URL.
3. **Dashboard Access Gate & Exam Guard Sign-In Routing (`DashboardsAccessGate.tsx`, `useExamAccessGuard.tsx`):** Pointed to legacy `/dashboards/{slug}/auth/login` (which previously rendered Qlex/Castoline UI) without `?next=...&pathway=...`.
