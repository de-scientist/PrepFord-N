# PREPFORD-N — PHASE K.1
# Defect Remediation Report

**Date:** 2026-12-02

---

## 1. Evidence-Backed Defects Found & Remediated

| ID | Severity | Defect Description | Affected Files | Remediation & Verification |
|---|---|---|---|---|
| DEF-K1-01 | **P1** | Admin Console (`/dashboards/admin`), `AdminConsoleWorkspace`, admin nav links, and admin dev persona remained shipped, contradicting strictly learner-facing product scope | `src/app/dashboards/admin/page.tsx`, `src/components/admin/AdminConsoleWorkspace.tsx`, `PrepFordWorkspaceNav.tsx`, `DevAuthQuickPanel.tsx`, `src/lib/frontend-data/*`, `nclexRouteBoundary.ts` | Deleted admin route & component, removed admin links/types/fixtures, blocked `/dashboards/admin` & `/admin` (verified HTTP 404). Covered by `ADMIN-01`. |
| DEF-K1-02 | **P1** | "All Nursing Programs" dropdown item and `/pages/entrance` combined programme selector remained in public navigation and footer | `src/app/(web)/includes/navbar/index.tsx`, `footer/index.tsx`, `pages/entrance/page.tsx`, `siteLinks.ts` | Removed from navbar, footer, and `SITE_LINKS`; `/pages/entrance` redirects to `/#nursing-pathways`. Covered by `SCOPE-01`. |
| DEF-K1-03 | **P1** | Broken logo asset references (`/logo.png` in `AuthSplitLayout.tsx` and `(web)/layout.tsx`; missing `/logo/logo-dark.png` in RN/PN `Navbar.tsx`) | `AuthSplitLayout.tsx`, `(web)/layout.tsx`, `nclex-{rn,pn}/includes/navbar/Navbar.tsx`, `PrepFordWorkspaceNav.tsx` | Standardized all surfaces to approved `/prepford-logo.png` and added logo + `PrepFord NCLEX` brand to workspace nav. Verified 0 broken logos in browser QA + `BRAND-01`. |
| DEF-K1-04 | **P2** | Generic `PrepFord` branding and missing route-level titles/`noindex` on 26 RN/PN learner routes and `/auth/*` | `brand.ts`, `config.ts`, `app/layout.tsx`, `(web)/layout.tsx`, `auth/layout.tsx`, `nclex-{rn,pn}/layout.tsx`, 26 nested `vista/**/page.tsx` | Upgraded brand to `PrepFord NCLEX`, added server-side `Metadata` titles and `robots: { index: false, follow: false }` on all private routes. |
| DEF-K1-05 | **P2** | `/pages/faqs` rendered copy-pasted generic `AboutPage` content and `/pages/about-us` used generic template styling | `src/app/(web)/pages/(more)/faqs/page.tsx`, `about-us/page.tsx` | Replaced with authentic PrepFord NCLEX FAQ (with `FAQPage` + `BreadcrumbList` JSON-LD) and clinical About page. |
| DEF-K1-06 | **P2** | UI components (`FrontendExamRunner.tsx`, `FrontendDashboardHub.tsx`) imported directly from `devFixtureProvider.ts` | `service.ts`, `FrontendExamRunner.tsx`, `FrontendDashboardHub.tsx` | Re-exported pure helpers through `src/lib/frontend-data/service.ts` and decoupled UI components. Covered by `ARCH-01`. |
| DEF-K1-07 | **P2** | Missing `robots.ts`, `sitemap.ts`, `manifest.ts`, and homepage AEO FAQ section; private routes listed in `SITE_LINKS` JSON-LD | `src/app/robots.ts`, `sitemap.ts`, `manifest.ts`, `geo-aeo-faq.tsx`, `home.tsx`, `siteLinks.ts` | Implemented complete SEO/GEO/AEO foundation with strict private-route exclusion. Verified HTTP 200 & `SEO-01`. |
| DEF-K1-08 | **P2** | Fixed dashboard `Navbar` (`h-16`) overlapped top of `PrepFordWorkspaceNav`; mobile footer inherited desktop sidebar `marginLeft`; oversized mobile navbar title | `PrepFordWorkspaceNav.tsx`, `nclex-{rn,pn}/includes/navbar/Navbar.tsx`, `footer/Footer.tsx` | Added `mt-16` clearance, zeroed mobile footer sidebar offset, and refined mobile typography. Verified 40/40 responsive checks with 0 overflow. |

---

## 2. Outstanding Non-Critical Limitations (Documented)

- **P3 (Expected while backend is paused):** Legacy `useCurrentSystemUser` hook inside dashboard shell logs `401 Unauthorized` in browser console when unauthenticated against `/api/users/user?fetchtype=current`. Zero `pageerror`s and zero functional impact; will resolve automatically when live backend authentication resumes.
- **Deferred (Backend Paused):** Live psychometric IRT engine, live Stripe/PayPal payment execution, and durable server-side persistence remain deferred by design.
