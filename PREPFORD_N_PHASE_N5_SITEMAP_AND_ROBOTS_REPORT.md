# PREPFORD-N — PHASE N.5 SITEMAP AND ROBOTS REPORT

**Date:** 2026-12-21  
**Status:** Implemented & Automated-Tested

---

## 1. Sitemap (`src/app/sitemap.ts`)

- Generates `54` canonical URLs under `https://www.prepford.com`:
  - `16` static public routes (`/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/features`, `/educators`, `/editorial-policy`, `/pages/subscriptions`, `/pages/faqs`, `/pages/about-us`, `/pages/blogs`, `/pages/reviews`, `/explore`, `/pages/contact-us`, `/pages/privacy-policy`, `/pages/terms-of-service`)
  - `7` Study Guide category routes (`/study-guide/[category]`)
  - `31` Study Guide subject routes (`/study-guide/[category]/[subject]`)
- `lastModified` updated to `2026-12-21`.
- Excludes `/dashboards`, `/auth`, `/api`, `/web`, `/admin`, `/pages/exams`, `/pages/entrance`, `/pages/seek`, `/pages/create`, `/pages/actions`, and non-NCLEX routes.

## 2. Robots (`src/app/robots.ts`)

- Points `sitemap` to `https://www.prepford.com/sitemap.xml` (eliminating the previous apex redirect).
- Allows all public educational hubs, Study Guide routes, and `/llms.txt`.
- Disallows `/dashboards/`, `/auth/`, `/api/`, `/web/`, `/admin`, `/pages/entrance`, `/pages/actions`, `/pages/create`, `/pages/seek`, `/pages/heed/`, `/pages/exams/`, `/pages/shop`.

## 3. Verification Status

- **Implemented & Automated-tested:** `N5-SEO-04`, `SEO-02`, `SEO-03` pass.
