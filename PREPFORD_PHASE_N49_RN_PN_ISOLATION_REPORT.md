# PREPFORD — PHASE N.4.9 RN / PN ISOLATION REPORT

**Date:** 2026-12-23

## 1. Isolation Boundaries Verified
- **Route Boundary (`src/middleware.ts`, `src/lib/config/nclexRouteBoundary.ts`):** Blocks non-NCLEX pathways with `404`.
- **Program Identity (`src/lib/config/nclexProgramIdentity.ts`):** Enforces `NCLEX_RN` and `NCLEX_PN` allowlists across BFF routes (`program`, `subject`, `assessment`, `exam`, `result`, `subscription/item`, `subscription/package`).
- **Free Access Scoping:** `prepford_free_access_v1:NCLEX_RN:{learnerKey}` and `prepford_free_access_v1:NCLEX_PN:{learnerKey}` are strictly isolated.
- **Upgrade & Login Return URLs:** `/dashboards/nclex-rn` and `/dashboards/nclex-pn` preserve pathway-specific `next` and `pathway` query parameters in `/auth/login` links (browser-verified).
- **Global Search:** `SeekModal`, `pages/seek`, and `PrepFordWorkspaceNav` resolve RN and PN pathway-aware destinations (`Shared Global Search` tests passing).

## 2. Verification Status
- **Automated-Test Verified:** `Phase A`, `Phase B`, `N44-ISO-01`, `N49-FREE-01`, `Shared Global Search`, `Decision B`.
- **Public Browser Verified:** `/nclex-rn`, `/nclex-pn`, `/dashboards/nclex-rn`, `/dashboards/nclex-pn`, `/auth/login`.
- **Authenticated Cross-Pathway Acceptance:** **BLOCKED** (authorized RN/PN accounts unavailable).
