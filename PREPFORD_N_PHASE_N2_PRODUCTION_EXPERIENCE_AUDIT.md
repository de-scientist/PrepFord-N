# PREPFORD-N — PHASE N.2 PRODUCTION EXPERIENCE AUDIT

**Date:** 2026-12-18  
**Audited Files:** `src/components/ui/state-views.tsx`, `src/components/account/SubscriptionsWorkspace.tsx`, `src/components/account/SupportFeedbackWorkspace.tsx`, `src/components/assessments/CatWorkspace.tsx`, `src/components/dashboards/learner/PerformanceIntelligenceWorkspace.tsx`, `src/components/dashboards/learner/FrontendDashboardHub.tsx`

---

## 1. Development Messaging & Production Experience Findings

1. **Obsolete Phase K / Development-Mode Copy (`src/`):**
   - `git grep -n -E "Simulated Ticket|Current Preview Plan|Preview Plan in Dev Mode|Phase K|Backend integration is paused|Frontend Development Mode" -- src/components/ src/app/` initially matched 3 leftover strings in `SubscriptionsWorkspace.tsx` and `SupportFeedbackWorkspace.tsx`.
   - **Remediated (N2-03):** Gated `"Current Preview Plan:"`, `"Preview Plan in Dev Mode"`, and `DEV_PROMO_CODES` form behind `isSimulated` in `SubscriptionsWorkspace.tsx` (live mode shows `"Current Plan:"` and `"Compare & Subscribe"` link to `.../subscriptions/packages`). Gated `"Simulated Ticket Recorded"` vs `"Support Ticket Recorded"` behind `isSimulated` and added `try/catch` error handling in `SupportFeedbackWorkspace.tsx`.

2. **Live-Mode Analytics Failure (`PerformanceIntelligenceWorkspace.tsx`):**
   - **Remediated (N2-02):** `PerformanceIntelligenceWorkspace.tsx` previously called `Promise.all([svc.listAttempts(pathway), svc.listQuestions(pathway)])` unconditionally, causing `LiveBackendProvider.listQuestions()` to throw `LiveProviderUnavailableError` in production and hide all learner attempts. Gated `svc.listQuestions(pathway)` behind `svc.isSimulated`.

3. **Live Production (`https://www.prepford.com`) Deployment Drift:**
   - **Browser-Observed FAIL:** Live `https://www.prepford.com/dashboards/nclex-rn` and `https://www.prepford.com/dashboards/nclex-pn` still display the old `"Frontend Development Mode — Simulated Data: Backend integration is paused for Phase K..."` banner and `"Simulated Readiness"` labels because `https://www.prepford.com` has not yet been deployed with the local Phase N / N.1 / N.2 changes.
   - **Local Production Build (`http://localhost:3000`):** **PASS** — zero Phase K / dev banners rendered across `/auth/login`, `/dashboards/nclex-rn`, `/dashboards/nclex-pn`, and `/pages/seek`, and unauthenticated `401` states fail closed cleanly.

---

## 2. Failure-State Verification

| Scenario | Automated-Tested | Browser-Tested (Local) | Browser-Tested (Prod) | Notes |
|---|---|---|---|---|
| Unauthenticated `/api/users/user?fetchtype=current` (`401`) | Yes | **PASS** | **PASS (401 observed)** | Sidebar fails closed to `"Pathway Unavailable"`. |
| Unauthenticated `/api/ai-tutor/chat` (`401`) | Yes | Verified in N.1 | **NOT TESTED** | Returns `401` with honest error & Retry. |
| Expired session / backend 5xx / timeout / empty states | Yes (`phase-n-verification.test.ts`, `phase-m*.test.ts`) | **NOT TESTED** | **NOT TESTED** | Requires live authenticated session or fault injection. |
