# PREPFORD — PHASE N.4.6 RN/PN ISOLATION REPORT

**Date:** 2026-12-22

## Verification Summary
- **Route Boundary:** `middleware.ts` and `nclexRouteBoundary.ts` preserve the non-NCLEX exclusion boundary (`ati-teas`, `hesi-a2`, `lpn-nursing`, `rn-nursing`, etc. return `notFound()`).
- **BFF & Catalogue Isolation:** Subject, course, assessment, exam, and result BFF routes enforce RN/PN pathway scoping.
- **Free Access Storage Isolation:** `getFreeAccessStorageKey` separates `NCLEX_RN` and `NCLEX_PN` per learner key (`N46-FREE-02`).
- **Global Search Isolation:** `filterSeekItemsForActiveScope` filters out cross-pathway and excluded non-NCLEX tracks (`N46-SEEK-01`).

## Status Classification
- **Implemented & Unit-test verified:** `Phase A`, `Phase B`, `Phase E (ISO-01..03)`, `N44-ISO-01`, `N46-FREE-02`, `N46-SEEK-01`.
- **Browser verified (public):** `/nclex-rn`, `/nclex-pn`, `/auth/login?pathway=NCLEX_RN`, `/auth/login?pathway=NCLEX_PN`.
- **Authenticated verified:** **Blocked** (authorized RN/PN accounts unavailable).
- **Production verified:** **Not tested**.
