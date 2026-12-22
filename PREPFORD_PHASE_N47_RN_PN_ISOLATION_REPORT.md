# PREPFORD — PHASE N.4.7 RN/PN ISOLATION REPORT

**Date:** 2026-12-22

## Verification Summary
- **Middleware Boundary:** `src/middleware.ts` and `src/lib/config/nclexRouteBoundary.ts` enforce non-NCLEX route exclusions (`404` rewrite) and preserve `NCLEX_RN` / `NCLEX_PN` isolation.
- **BFF & Catalogue Isolation:** `subscription/item/route.ts` and `subscription/package/route.ts` enforce NCLEX pathway scoping and learner ownership filtering.
- **Free Access & Search Isolation:** `freeAccessEntitlement.ts` isolates `NCLEX_RN` and `NCLEX_PN` storage keys per learner; `seekBrandConfig.ts` filters search results by active pathway.

## Status Classification
- **Implemented:** Preserved intact.
- **Unit-test verified:** `Phase A`, `Phase B`, `Phase E`, `N46-FREE-02`, `N46-SEEK-01` pass in `npm test` (`260/260`).
- **Browser verified (public):** `/nclex-rn`, `/nclex-pn`, `/auth/login?pathway=NCLEX_RN`, `/auth/login?pathway=NCLEX_PN`.
- **Authenticated verified:** **Blocked** (authorized RN/PN accounts unavailable).
- **Production verified:** Not tested.
