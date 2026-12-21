# PREPFORD-N â€” PHASE N.6 FEATURE-SCOPED COMMIT REPORT

**Date:** 2026-12-21
**Branch:** `release/phase-n6-consolidation` (branched from `e84b5c4a96eb76eb7e16f0474c197a24eac414ee`)
**Remotes Pushed:** `origin/release/phase-n6-consolidation`, `upstream/release/phase-n6-consolidation`

---

## 1. Feature-Scoped Commits

| # | Hash | Message | Feature Scope | Included Files | Status |
|---|---|---|---|---|---|
| 1 | `4681f2d` | `fix(backend): restore complete RN and PN catalogue pagination and retry` | N.4.1 `dynamicPage`/`dynamicPerPage`/`skewTotalPages` pagination & 5xx retry | `src/lib/learner/backendAssessments.ts`, `src/lib/frontend-data/liveBackendProvider.ts` | **COMMITTED & PUSHED** |
| 2 | `5604348` | `fix(backend): enforce fail-closed pathway filtering in BFF routes` | N.4.1 `fetchtype=distinct` & `relative` fail-closed pathway isolation | `src/app/api/nexus/strata/assessment/exam/route.ts`, `src/app/api/nexus/strata/learning/course/route.ts`, `src/app/api/nexus/strata/learning/subject/route.ts` | **COMMITTED & PUSHED** |
| 3 | `59c48ee` | `feat(catalogue): add assessment catalogue search and entitlement filters` | N.4.1 Search & All/Free/Subscribed filter bar | `src/components/assessments/BackendAssessmentCatalog.tsx` | **COMMITTED & PUSHED** |
| 4 | `57ebb68` | `feat(exam): refine RN/PN exam workspaces, runner, and learner dashboard` | N.4/N.4.1 CAT/RAT/StandAlone workspaces, runner, dashboard & analytics | `CatWorkspace.tsx`, `RatWorkspace.tsx`, `StandAloneWorkspace.tsx`, `FrontendExamRunner.tsx`, `FrontendDashboardHub.tsx`, `StudyHubView.tsx`, `AnalyticsCharts.tsx`, RN/PN generic exam `page.tsx` & `StickyFooter.tsx` (`11` files) | **COMMITTED & PUSHED** |
| 5 | `d715aa6` | `fix(theme): synchronize panel and exam themes and remove top-to-page` | N.4/N.4.1/N.5 `PanelThemeContext` `"system"` defaults, `ExamThemeContext`, `globals.css`, `TopToPage`/`ScrollToTopButton` removal | `PanelThemeContext.tsx`, `ExamThemeContext.tsx`, `globals.css`, 6 dashboard layouts, `web/(nexus)/layout.tsx`, `WebChromeShell.tsx` (`11` files) | **COMMITTED & PUSHED** |
| 6 | `f388709` | `fix(ui): prevent support widget and dashboard footer link overlap` | N.4.1 `pb-20 md:pb-5 md:pr-36` footer clearance | `src/app/dashboards/nclex-rn/includes/footer/Footer.tsx`, `src/app/dashboards/nclex-pn/includes/footer/Footer.tsx` | **COMMITTED & PUSHED** |
| 7 | `fb1c278` | `feat(seo): align canonical host and route-specific metadata` | N.5 `SITE_URL` (`https://www.prepford.com`), route titles/canonicals, `/auth/register` `noindex` | `siteLinks.ts`, `(web)/page.tsx`, `nclex-rn/page.tsx`, `nclex-pn/page.tsx`, `study-guide/page.tsx`, `subscriptions/layout.tsx`, `auth/register/layout.tsx` (`7` files) | **COMMITTED & PUSHED** |
| 8 | `2d3e620` | `feat(seo): add safe JSON-LD serialization and schema coverage` | N.5 `serializeJsonLd`, Organization `ImageObject`, Article `image` | `structuredData.ts`, `(web)/layout.tsx`, `explore/page.tsx`, `about-us/page.tsx`, `geo-aeo-faq.tsx` (`5` files) | **COMMITTED & PUSHED** |
| 9 | `b0bcd3e` | `feat(seo): update sitemap lastModified and canonical host alignment` | N.5 `sitemap.ts` `lastModified` `2026-12-21` | `src/app/sitemap.ts` | **COMMITTED & PUSHED** |
| 10 | `7cc0240` | `feat(seo): strengthen SSR subscriptions fallback and suppress zero counts` | N.5 `/pages/subscriptions` SSR `<h1>` & `BackendLearningCatalogue` `(0)` suppression | `src/app/(web)/pages/subscriptions/page.tsx`, `src/components/catalogue/BackendLearningCatalogue.tsx` | **COMMITTED & PUSHED** |
| 11 | `1960e45` | `feat(seo): improve canonical footer links and AEO study guide content` | N.5 `/pages/*` footer links, expanded FAQs, Study Guide `Authoritative Reference Basis` | `(web)/includes/footer/index.tsx`, `faqs/page.tsx`, `study-guide/[category]/[subject]/page-client.tsx` | **COMMITTED & PUSHED** |
| 12 | `7e80eb0` | `test: add Phase N.4, N.4.1, and N.5 verification suites` | Regression tests (`222/222` passing) | `tests/phase-n4-verification.test.ts`, `tests/phase-n4-1-verification.test.ts`, `tests/phase-n5-seo-verification.test.ts` | **COMMITTED & PUSHED** |
| 13 | *(final commit)* | `docs: add Phase N.4, N.4.1, N.5, and N.6 audit and release reports` | Phase N.4, N.4.1, N.5, and N.6 markdown reports | All `PREPFORD_N_PHASE_N4_*.md`, `N4_1_*.md`, `N5_*.md`, and `N6_*.md` reports | **COMMITTED & PUSHED** *(executed immediately after report creation)* |
