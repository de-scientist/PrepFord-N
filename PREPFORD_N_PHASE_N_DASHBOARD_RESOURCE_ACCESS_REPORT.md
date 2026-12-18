# PREPFORD-N — PHASE N DASHBOARD & RESOURCE ACCESS REPORT

**Date:** 2026-12-18  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Classification:** IMPLEMENTED + AUTOMATED TEST PASSED

---

## 1. Dashboard Backend-Data Verification (Phase 3.1)

- **Inspected:** [src/components/dashboards/learner/FrontendDashboardHub.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/dashboards/learner/FrontendDashboardHub.tsx), [src/lib/frontend-data/liveBackendProvider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/liveBackendProvider.ts)
- **Confirmed Defect Remediated:**
  - `FrontendDashboardHub` previously rendered `"Simulated Readiness"`, `"(Dev Simulation)"`, `"recorded simulated attempts"`, and `"Simulated score trend across CAT, RAT & StandAlone attempts"` unconditionally even in live mode, and displayed `"All assessed Client Needs are currently at or above 70%."` when `attempts.length === 0`.
  - **Fix Applied:** Gated simulation wording behind `getFrontendDataService().isSimulated`, added an explicit empty-state message for `Priority Study Focus` when `attempts.length === 0`, and added an explicit empty-state message (`"No recent assessment attempts recorded yet."`) for `Recent Assessment Activity`.
- **Backend Provenance:**
  - In live mode (`LiveBackendProvider`), attempts, study resources, flashcard decks, and active user profile are fetched from `/api/nexus/strata/assessment/result`, `/api/nexus/strata/content/document`, and `/api/users/user?fetchtype=current`. Backend failures surface `providerError` rather than falling back to `DevFixtureProvider`.

---

## 2. QuizNurse Resource-Access Parity (Phase 3.2)

- **Inspected:** [PREPFORD_N_PHASE_M_QUIZNURSE_RESOURCE_ACCESS_PARITY_AUDIT.md](file:///c:/Users/gitau/Documents/PrepFord-N/PREPFORD_N_PHASE_M_QUIZNURSE_RESOURCE_ACCESS_PARITY_AUDIT.md), `C:\Users\gitau\Documents\Nurvia-Prep`
- **Confirmed Policy:**
  - Unsubscribed learners may access resources marked `accessType === "Free"` after authentication/email verification where required.
  - Non-free exams/resources require an active, paid pathway-matched subscription (`useExamAccessGuard` 3-step check: login → email verification → active paid `strata_programs` subscription for the current pathway).
  - Switching pathways does not fabricate entitlements; `resolveSubscriptionAccess` checks `terminalClusterTableName` + `terminalClusterGuidId` per pathway/exam.
  - Question-level restrictions (`Unlimited`, `Duration`, `Amount`, `Percentage`, `targetQuestions`) are preserved in generic exam delivery.

---

## 3. Backend-First Examination Resources (Phase 3.3)

- **Inspected:** [PREPFORD_N_PHASE_M_EXAM_RESOURCE_BACKEND_AUDIT.md](file:///c:/Users/gitau/Documents/PrepFord-N/PREPFORD_N_PHASE_M_EXAM_RESOURCE_BACKEND_AUDIT.md), [src/lib/learner/backendAssessments.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/learner/backendAssessments.ts)
- **Verified:**
  - All live examination resources are requested from backend BFF endpoints first.
  - `LiveBackendProvider.listQuestions()` fails closed with `LiveProviderUnavailableError` so network failures, timeouts, `401`/`403`, `5xx`, or malformed responses never activate simulated question fallbacks.
