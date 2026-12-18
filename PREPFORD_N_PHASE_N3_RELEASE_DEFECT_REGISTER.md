# PREPFORD-N — PHASE N.3 RELEASE DEFECT REGISTER

**Date:** 2026-12-18  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Branch:** `main` (`a666b78` + uncommitted Phase N.1/N.2 changes)

---

## Consolidated Defect Status

| ID | Severity | Scope | Resolution Status | Automated Tested | Local Browser Tested | Production Tested | Overall Status |
|---|---|---|---|---|---|---|---|
| **N2-01** | **P1** | `src/lib/ai/actionLayer.ts`, `src/components/ai/PrepFordAiDrawer.tsx` | Resolved in source (`navigate_resource` fail-closed via `resolvePrepFordAiLink`, real `isAuthenticated` state, `closeAi()` on navigation) | **Yes** (`tests/phase-n2-verification.test.ts` — `AI-LINK-05`, `N2-01`) | Partial (unauthenticated AI drawer open/close verified; authenticated action execution blocked) | **No** (pre-deploy drift `N2-04`) | **RESOLVED IN SOURCE & AUTOMATED TESTS** (Auth browser & prod pending) |
| **N2-02** | **P1** | `src/components/dashboards/learner/PerformanceIntelligenceWorkspace.tsx` | Resolved in source (`svc.listQuestions(pathway)` gated behind `svc.isSimulated`) | **Yes** (`tests/phase-n2-verification.test.ts` — `N2-02`) | **Blocked** (requires auth) | **No** (pre-deploy drift `N2-04`) | **RESOLVED IN SOURCE & AUTOMATED TESTS** (Auth browser & prod pending) |
| **N2-03** | **P2** | `src/components/account/SubscriptionsWorkspace.tsx`, `src/components/account/SupportFeedbackWorkspace.tsx` | Resolved in source (dev-preview labels, `DEV_PROMO_CODES`, `activateSimulatedPlan` gated behind `isSimulated`; `try/catch` on ticket submit) | **Yes** (`tests/phase-n2-verification.test.ts` — `N2-03`) | **Blocked** (requires auth) | **No** (pre-deploy drift `N2-04`) | **RESOLVED IN SOURCE & AUTOMATED TESTS** (Auth browser & prod pending) |
| **N2-04** | **P1 (Ops/Deploy)** | `https://www.prepford.com/dashboards/nclex-{rn,pn}` | Local release candidate is clean; live production serves an older pre-Phase-N build showing `"Phase K"` / `"Frontend Development Mode"` banner | N/A | **Yes** (`http://localhost:3000` clean) | **Confirmed Open** (pre-deployment smoke check pending in Phase 7) | **OPEN (Awaiting Authorized Deploy)** |
| **F-02** | **P1 (Verification)** | PN Assessment Lifecycle (`https://www.prepford.com`) | Code and backend contracts verified in source and automated tests; live production end-to-end PN assessment lifecycle requires authorized subscribed PN account with remaining attempts | **Yes** (unit/integration contracts) | Partial (earlier `54f5083` local exam start/upsert; not re-run with auth in N.3) | **Blocked** (no authorized subscribed PN account with remaining attempts) | **OPEN — PARTIALLY VERIFIED** |

---

## Additional Observation (Non-Blocking, Gated)
- `src/app/(web)/pages/subscription/item/SubscriptionItem.tsx:165` and `src/components/catalogue/BackendLearningCatalogue.tsx:90` still contain `"frontend development mode"` strings, but both components explicitly gate those views behind `if (getFrontendDataService().isSimulated)` and render `LiveSubscriptionItem` / `LiveBackendLearningCatalogue` in live mode.
