# PREPFORD-N — PHASE M BASELINE AUDIT

**Date:** 2026-12-18  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Branch:** `main`  
**HEAD Commit:** `54f50836cb664b2bcc3126fd9741ce00967fddc6`  

---

## 1. Git Baseline & Synchronization

- **Current Branch:** `main`
- **HEAD:** `54f50836cb664b2bcc3126fd9741ce00967fddc6` (`docs: add implementation and verification reports`)
- **Origin Remote:** `https://github.com/de-scientist/PrepFord-N.git` (`origin/main` at `54f50836cb664b2bcc3126fd9741ce00967fddc6`, `0` ahead / `0` behind)
- **Upstream Remote:** `https://github.com/rhenisstate-stack/PrepFord.git` (`upstream/main` at `54f50836cb664b2bcc3126fd9741ce00967fddc6`, `0` ahead / `0` behind)
- **Untracked Files Preserved:**
  - `PREPFORD_N_MASTER_IMPLEMENTATION_COMMIT_AND_BROWSER_VERIFICATION_REPORT.md`
- **Baseline Test Suite:** `npm test` passed (`179` tests, `179` passed, `0` failed, `0` skipped).

---

## 2. Existing Implementation Status & Known Production Defects

Based on `PREPFORD_N_MASTER_IMPLEMENTATION_COMMIT_AND_BROWSER_VERIFICATION_REPORT.md` and Phase 0 codebase inspection:

1. **Workstream 1A — Assessment Reliability:**
   - RN & PN `/vista/assessment/standalone`, `/cat`, and `/rat` fail in production with `LiveProviderUnavailableError` because `src/lib/frontend-data/service.ts` selects `LiveBackendUnavailableProvider` whenever `NODE_ENV === "production"` and `DevFixtureProvider` otherwise.
   - PN examination-card navigation in `Strata Exams` (`/dashboards/nclex-pn/vista/assessment/exams/absolute/overview`) navigates to an invalid 404 route (`/dashboards/exams/vista/strata/assessment/learning/sections/distinct/overview`).
   - Local PN Q2 answer-upsert returned HTTP 500 on `POST /api/nexus/strata/assessment/exam/upserts`.
2. **Workstream 1B — Account Experience & Session Reliability:**
   - Clicking `Account Settings` in `AccountIdentityMenu` prefetches RSC payloads without navigating.
   - `/dashboards/nclex-{rn,pn}/vista/profile` remains on skeleton placeholders with `LiveProviderUnavailableError`.
   - Intermittent HTTP 403 (`"Session verification service unavailable. Failing closed."`) and HTTP 500 on `GET /api/auth/session` and `GET /api/users/user?fetchtype=current`.
   - Production `POST /api/auth/logout` returns HTTP 200 and clears the backend session, but the client does not auto-redirect off `/dashboards/nclex-rn`.
3. **Workstream 1C — AI Tutor HTTP 503:**
   - `POST /api/ai-tutor/chat` returns HTTP 503 in both local and production environments.
4. **Workstream 1D — Shared Search & Cross-Product Verification:**
   - PrepFord search (`SeekModal` and `/pages/seek`) verified in local and production PrepFord; QuizNurse (`C:\Users\gitau\Documents\Nurvia-Prep`) live browser verification pending.
5. **Workstream 1E — F-02 Production PN Lifecycle Closure:**
   - Remains **OPEN — PARTIALLY VERIFIED** pending an eligible subscribed PN learner account with remaining attempts in production.

---

## 3. Existing Backend Integration Architecture

- Next.js App Router BFF routes under `src/app/api/**` forward authenticated requests to the CastoLine backend (`SKEW_LINE_ACTIVE_BACKEND` / `src/lib/api/`).
- Assessment routes under `src/app/api/nexus/strata/assessment/**`: `assessment`, `exam`, `exam/diy`, `exam/upserts`, `question`, `result`, `section`.
- Learning/content routes under `src/app/api/nexus/strata/learning/**` and `src/app/api/nexus/strata/content/**`.
- Subscription routes under `src/app/api/nexus/dominion/subscription/**`: `item`, `package`.
- Auth/session routes under `src/app/api/auth/**` and `src/app/api/users/user`.

---

## 4. Existing RN/PN Dashboard Data Sources

- `src/app/dashboards/nclex-rn/page.tsx` and `src/app/dashboards/nclex-pn/page.tsx` render `FrontendDashboardHub`.
- `FrontendDashboardHub` and workspace components (`ProfileSecurityWorkspace`, `CatWorkspace`, `RatWorkspace`, `StandAloneWorkspace`, `StudyLibraryWorkspace`, `FlashcardsWorkspace`, `NotesWorkspace`, `BookmarksWorkspace`, `VideosWorkspace`, `PerformanceIntelligenceWorkspace`, `ClientNeedsWorkspace`, `SubscriptionsWorkspace`, `SupportFeedbackWorkspace`) currently call `getFrontendDataService()`.
- In development (`NODE_ENV !== "production"`), `getFrontendDataService()` returns `DevFixtureProvider` (simulated fixtures). In production (`NODE_ENV === "production"`), it returns `LiveBackendUnavailableProvider`, which throws `LiveProviderUnavailableError` for almost all methods.

---

## 5. Existing Resource-Access & Theme Architecture

- **Resource-Access:** QuizNurse reference implementation is located in `C:\Users\gitau\Documents\Nurvia-Prep` and will be audited in Phase 2 before modifying PrepFord resource-access rules.
- **Theme Architecture:** `PanelThemeContext.tsx` (`src/lib/contexts/panel/layout/theme/PanelThemeContext.tsx`), `ThemeToggleButton.tsx`, `ThemeDropdown.tsx`, and `ExamThemeContext.tsx` manage light/dark/system/custom themes and `localStorage` persistence, but dashboard components and third-party charts/overlays require a full audit for dark-mode completeness and PrepFord palette consistency.

---

## 6. Known Test & Browser Verification Limitations

- Windows PowerShell 5.1 environment (no `rg`; use `findstr` / `Select-String`).
- Browser verification sandbox may restrict `page.evaluate` / `localStorage` direct inspection and redact screenshots on sensitive/authenticated routes.
- Production PN lifecycle verification (F-02) depends on authorized access to a subscribed PN learner account with remaining attempts.
