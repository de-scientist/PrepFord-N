# PREPFORD-N — PHASE N.4.2 FINAL GATE REGISTER

**Date:** 2026-12-21 / 2026-12-22  
**Production Commit:** `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`  
**Local Working Tree:** Uncommitted N.4.2 remediation + reports

| Gate | Required evidence | Status |
|---|---|---|
| N.6 sitemap discrepancy | URL-by-URL reconciliation (`54` vs `33`) and verified sitemap | **PASS** |
| N.6 pre-release checks | `222/222` tests, `tsc`, `lint`, `diff --check`, `488/488` build, local browser | **PASS** |
| N.6 Git release | Merge `6654d15` on `main`, `origin/main`, `upstream/main` | **PASS** |
| N.6 production deployment | Live `https://www.prepford.com` verified across 10 routes + redirects + API boundaries | **PASS** |
| RN authenticated lifecycle | Production RN session verified; `distinct/overview`, PN leakage, `0 Questions` defects found | **FAIL** |
| PN authenticated lifecycle | No authorized PN learner account available | **BLOCKED** |
| F-02 | No authorized subscribed PN learner account available | **BLOCKED** |
| CAT | Backend CAT endpoint pending (`LearnerDashboardView.tsx`); `Launch CAT` hit entitlement modal | **BLOCKED** |
| RAT | Backend catalogue leaked 5 PN RAT items in RN; no subscribed attempt completed | **PARTIAL** |
| StandAlone | Backend catalogue loaded 74 RN items (with 5 PN RAT leaks); no subscribed attempt completed | **PARTIAL** |
| Assessment integrity | Server-authoritative scoring/key stripping verified; live submission/persistence blocked on `0 Questions` | **PARTIAL** |
| Responsive/theme regression | Public routes **PASS** (`1280x800`, `1024x768`, `390x844`, `360x800`, dark); Reports pagination occluded | **PARTIAL** |
