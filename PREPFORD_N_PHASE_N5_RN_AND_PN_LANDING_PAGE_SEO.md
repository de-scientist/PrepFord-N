# PREPFORD-N — PHASE N.5 RN AND PN LANDING PAGE SEO

**Date:** 2026-12-21  
**Status:** Implemented & Automated-Tested

---

## 1. Metadata & Structured Data

- `/nclex-rn`:
  - Title: `NCLEX-RN Exam Preparation | Practice Questions & Study Resources | PrepFord`
  - Schemas: `WebPage`, `Course`, `BreadcrumbList` (all serialized with `serializeJsonLd`).
- `/nclex-pn`:
  - Title: `NCLEX-PN Exam Preparation | Practical Nursing Practice | PrepFord`
  - Description explicitly targets Practical/Vocational Nurse (LPN/LVN) candidates, focused data collection, medication safety, and practical nursing scenarios.
  - Schemas: `WebPage`, `Course`, `BreadcrumbList` (all serialized with `serializeJsonLd`).

## 2. Crawler-Visible Catalogue State Fix

- **Root Cause:** `src/components/catalogue/BackendLearningCatalogue.tsx` previously rendered `Practice Exams (0)` and `Subjects (0)` while `isExamsLoading` / `isSubjectsLoading` was true during SSR/initial mount.
- **Fix:** While loading or when an error occurs, tabs render `Practice Exams` and `Subjects` without `(0)`. Counts are only displayed after live backend data loads successfully.

## 3. Verification Status

- **Implemented & Automated-tested:** `N5-SEO-02`, `N5-SEO-03`, `N5-SEO-05` pass.
