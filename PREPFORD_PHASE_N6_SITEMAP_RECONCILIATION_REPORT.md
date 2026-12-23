# PREPFORD-N — PHASE N.6 SITEMAP RECONCILIATION REPORT

**Date:** 2026-12-21  
**Environment:** Local repository (`C:\Users\gitau\Documents\PrepFord-N`) & Production (`https://www.prepford.com`)  
**Integration Branch:** `release/phase-n6-consolidation` (`438108e5f3d97b5eb026c38b66d80a35eafeea9d`)  
**Final Gate Status:** **PASS**

---

## 1. Discrepancy Summary

- **Phase N.5 Reported Count:** `54` canonical URLs (`16` static + `7` categories + `31` subjects)
- **Phase N.6 Verified Count:** `33` unique canonical URLs (`16` static + `7` categories + `10` subjects)
- **Exact Difference:** `21` URLs (`54 - 33 = 21`)

## 2. Root Cause

`src/lib/study-guide-data.ts` (`STUDY_GUIDE_CATEGORIES`) has only ever had one commit in Git history (`f40b640`) and contains **7 categories** and **10 subjects** (`3` medical-surgical, `2` pharmacology, `1` maternal-newborn, `1` pediatrics, `1` mental-health, `1` fundamentals, `1` leadership-delegation). It never contained `31` subjects. The `54` figure in Phase N.5 prose reports (`PREPFORD_N_PHASE_N5_SITEMAP_AND_ROBOTS_REPORT.md`, `PREPFORD_N_PHASE_N5_STUDY_GUIDE_GEO_AEO_REPORT.md`, `PREPFORD_N_PHASE_N5_PERFORMANCE_AND_ACCESSIBILITY_REPORT.md`, `PREPFORD_N_PHASE_N5_FINAL_IMPLEMENTATION_REPORT.md`) was a documentation miscount of `31` subjects instead of the actual `10` in `STUDY_GUIDE_CATEGORIES`.

`src/app/sitemap.ts` dynamically maps all `16` static public routes + `7` category routes + `10` subject routes = **`33` unique canonical `https://www.prepford.com` URLs** with zero duplicates, zero trailing-slash variants, and zero query-string URLs.

## 3. URL Classification

- **33 Included Canonical URLs (`https://www.prepford.com`):**
  - 16 static public routes (`/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/features`, `/educators`, `/editorial-policy`, `/pages/subscriptions`, `/pages/faqs`, `/pages/about-us`, `/pages/blogs`, `/pages/reviews`, `/explore`, `/pages/contact-us`, `/pages/privacy-policy`, `/pages/terms-of-service`) — **Still valid and indexable**.
  - 7 Study Guide categories (`/study-guide/medical-surgical`, `/study-guide/pharmacology`, `/study-guide/maternal-newborn`, `/study-guide/pediatrics`, `/study-guide/mental-health`, `/study-guide/fundamentals`, `/study-guide/leadership-delegation`) — **Still valid and indexable**.
  - 10 Study Guide subjects (`/study-guide/medical-surgical/cardiovascular-disorders`, `/study-guide/medical-surgical/respiratory-compromise`, `/study-guide/medical-surgical/endocrine-emergencies`, `/study-guide/pharmacology/critical-antidotes`, `/study-guide/pharmacology/cardiovascular-medications`, `/study-guide/maternal-newborn/fetal-heart-monitoring`, `/study-guide/pediatrics/epiglottitis-vs-croup`, `/study-guide/mental-health/therapeutic-communication`, `/study-guide/fundamentals/isolation-precautions`, `/study-guide/leadership-delegation/rn-lpn-uap-delegation`) — **Still valid and indexable**.
- **Excluded Routes:**
  - `/auth/*`, `/dashboards/*`, `/api/*`, `/web/*`, `/admin`, `/pages/entrance`, `/pages/actions`, `/pages/create`, `/pages/seek`, `/pages/heed/*`, `/pages/exams/*`, `/pages/shop` — **Non-indexable / intentionally excluded** in `robots.ts` and route `noindex` metadata.
  - `/pages/subscription/package` (payment callback), `/pages/notes`, `/pages/resources`, `/pages/(more)/documentation`, and duplicate `About Us` template stubs (`live-sessions`, `mission`, `social-groups`, `team`, `values`, `vission`) — **Excluded** (transactional/legacy/duplicate).
- **21 Phantom Subject URLs from N.5 Prose:** **Removed/never existed** in `STUDY_GUIDE_CATEGORIES`.

## 4. Verification

- `robots.txt` (`https://www.prepford.com/robots.txt`) returns HTTP `200` and references `Sitemap: https://www.prepford.com/sitemap.xml`.
- `sitemap.xml` (`https://www.prepford.com/sitemap.xml`) returns HTTP `200` with `33` unique canonical `https://www.prepford.com` URLs and `lastmod` `2026-12-21`.
- `N5-SEO-04` and `SEO-02` automated tests pass.
