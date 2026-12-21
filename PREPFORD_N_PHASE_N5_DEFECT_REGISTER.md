# PREPFORD-N — PHASE N.5 DEFECT REGISTER

**Date:** 2026-12-21

| ID | Severity | Finding | Root Cause | Resolution | Status |
|---|---|---|---|---|---|
| `N5-DEF-01` | High | Canonical URLs, `sitemap.xml`, and `robots.txt` Sitemap directive pointed to `https://prepford.com` while production 308-redirects to `https://www.prepford.com` | `SITE_URL` in `src/lib/config/siteLinks.ts` defaulted to `https://prepford.com` | Updated default to `https://www.prepford.com` and normalized apex `prepford.com` to `www.prepford.com` | **Fixed & Automated/Browser-Verified** |
| `N5-DEF-02` | High | `/pages/subscriptions` initial SSR HTML had no `<h1>` (`NO_H1`) | `src/app/(web)/pages/subscriptions/page.tsx` rendered `<Suspense>` fallback with only `"Loading subscription catalogue…"` | Added `<h1>NCLEX-RN & NCLEX-PN Study Plans</h1>` and pathway links inside `<Suspense>` fallback | **Fixed & Automated/Browser-Verified** |
| `N5-DEF-03` | Medium | `BackendLearningCatalogue` exposed `Practice Exams (0)` and `Subjects (0)` during SSR / loading | Tab labels interpolated `filteredExams.length` and `filteredSubjects.length` before fetch completion | Suppressed `(0)` count while `isExamsLoading`/`isSubjectsLoading` or error state is active | **Fixed & Automated/Browser-Verified** |
| `N5-DEF-04` | Medium | `/auth/register` inherited `"Candidate Sign In"` title | Missing route-level metadata layout for `src/app/(web)/auth/register` | Added `src/app/(web)/auth/register/layout.tsx` with `Create Candidate Account` and `noindex, nofollow` | **Fixed & Automated/Browser-Verified** |
| `N5-DEF-05` | Medium | Raw `JSON.stringify` used in several JSON-LD `<script>` tags | Direct `JSON.stringify` instead of `serializeJsonLd` | Replaced with `serializeJsonLd` across all 7 affected files | **Fixed & Automated-Tested** |
| `N5-DEF-06` | Low | Footer links used rewrite aliases (`/blog`, `/faq`, `/terms-and-conditions`, `/privacy-policy`, `/contact`) instead of canonical `/pages/*` URLs | Legacy alias hrefs in `src/app/(web)/includes/footer/index.tsx` | Updated footer links to canonical `/pages/*` routes | **Fixed & Automated-Tested** |
