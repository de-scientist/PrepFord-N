# PREPFORD NCLEX — PHASE K.2
# Regression & Remediation Report

**Date:** 2026-12-03

---

## 1. Classified Defects & Remediations

| ID | Severity | Defect Summary | Affected Files | Fix Applied | Regression Test |
|---|---|---|---|---|---|
| `DEF-K2-01` | **P1 (High)** | Unauthenticated `useCurrentSystemUser` BFF polling emitted HTTP 401 console errors on every route; `/auth/login` & `/auth/register` stalled on `session.check()`; `/auth/register` lacked `DevAuthQuickPanel`. | `src/lib/hooks/users/account/current/useCurrentSystemUser.tsx`, `src/app/(web)/auth/login/page.tsx`, `src/app/(web)/auth/register/page.tsx` | Short-circuited BFF polling when `getFrontendDataService().isSimulated` is `true` (preserving real backend path when `false`); added `<DevAuthQuickPanel />` to `/auth/register`. | `Phase K.2 (K2-NET-01)`, `K2-UX-01` |
| `DEF-K2-02` | **P1 (High)** | RN/PN dashboard layouts mounted legacy `Navbar` + `LeftSidebar` + `RightSidebar`, causing duplicate headers (`Login / Register` vs `Sign out`), Study Library pointer-event click interception, legacy `strataService` HTTP 500s, and cross-pathway dev user-pill leakage. | `src/app/dashboards/nclex-rn/layout.tsx`, `src/app/dashboards/nclex-pn/layout.tsx`, `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx`, `src/app/dashboards/nclex-rn/includes/footer/Footer.tsx`, `src/app/dashboards/nclex-pn/includes/footer/Footer.tsx` | Removed legacy sidebars/navbar from RN & PN layouts; made `PrepFordWorkspaceNav` sticky (`sticky top-0 z-40`), wrapped desktop nav strip cleanly, and enforced pathway-aligned simulated user profile; updated dashboard footer links to canonical `/pages/*` routes. | `Phase K.2 (K2-LAYOUT-01)`, `K2-UX-01` |
| `DEF-K2-03` | **P1 (High)** | Duplicate document `<title>` prefix (`PrepFord NCLEX \| PrepFord NCLEX \| ...`) on `/auth/login`, `/auth/register`, `/dashboards/nclex-rn`, and `/dashboards/nclex-pn`. | `src/app/(web)/auth/layout.tsx`, `src/app/dashboards/nclex-rn/layout.tsx`, `src/app/dashboards/nclex-pn/layout.tsx` | Removed redundant `${APP_NAME} \| ` / `${APP_TITLE} \| ` from child layout `title.default` so root `template` applies cleanly once. | `Phase K.2 (K2-TITLE-01)` |
| `DEF-K2-04` | **P1 (High)** | Public `/nclex-rn` & `/nclex-pn` `"Go to RN/PN Learner Dashboard"` CTAs stalled on `"Opening Dashboard..."` and `BackendLearningCatalogue` / `SubscriptionItem` fired live BFF HTTP 500s in frontend-only mode. | `src/app/(web)/nclex-rn/page-client.tsx`, `src/app/(web)/nclex-pn/page-client.tsx`, `src/components/catalogue/BackendLearningCatalogue.tsx`, `src/app/(web)/pages/subscription/item/SubscriptionItem.tsx` | Routed hero CTAs cleanly to `/dashboards/nclex-rn` / `/dashboards/nclex-pn` in simulated dev mode (and `/auth/login?next=...` when live backend is enabled); guarded catalogue & subscription BFF hooks behind `!isSimulated` with honest Dev Preview rendering. | `Phase K.2 (K2-CTA-01)` |
| `DEF-K2-05` | **P2 (Medium)** | Study Library rendered raw Markdown syntax (`### `, `**...**`) as plain text. | `src/components/study/StudyLibraryWorkspace.tsx` | Added safe `StudyMarkdownContent` React renderer (headings, bullet lists, inline bold; zero `dangerouslySetInnerHTML`). | `Phase K.2 (K2-STUDY-01)` |
| `DEF-K2-06` | **P2 (Medium)** | Client Needs bar chart rendered unassessed domains at 0 height despite gray-bar legend; PN 4-step hero cycle left Step 4 orphaned in a 3-column grid. | `src/components/analytics/AnalyticsCharts.tsx`, `src/components/dashboards/learner/FrontendDashboardHub.tsx` | Added visible gray placeholder bar (`score: 10`, tooltip `"Not yet assessed"`) for unassessed domains; switched 4-step PN grid to `lg:grid-cols-4`. | `Phase K.2 (K2-UX-01)` |
| `DEF-K2-07` | **P2 (Medium)** | Public footer pointed `Subscription Plans` to `/subscriptions` instead of `/pages/subscriptions` and lacked PN parity links. | `src/app/(web)/includes/footer/index.tsx` | Updated to `/pages/subscriptions` and added `PN Practice Questions` & `NCLEX-PN Study Plans` links. | `Phase K.2 (K2-UX-01)` |
| `DEF-K2-08` | **P2 (Medium)** | Horizontal overflow at `360px` (`+34px`) and `390px` (`+4px`) on RN & PN dashboards. | `src/components/dashboards/learner/FrontendDashboardHub.tsx` | Added `min-w-0` to grid card children and `overflow-x-clip` to outer container. | Verified live in Playwright (`0px` overflow) |
| `DEF-K2-09` | **P2 (Medium)** | Horizontal overflow at `360px` (`+63px`) and `390px` (`+33px`) on Study Library due to unconstrained native `<select>` elements. | `src/components/study/StudyLibraryWorkspace.tsx` | Added `w-full min-w-0` to course/subject `<select>` elements and `overflow-x-clip` to outer container. | Verified in final build & code review |

---

## 2. Regression Suite Summary

- Added `tests/phase-k2-acceptance.test.ts` (6 new regression test cases).
- All **99/99** automated tests pass (0 failed, 0 skipped), preserving 100% of Phases A–K.1 guarantees.
