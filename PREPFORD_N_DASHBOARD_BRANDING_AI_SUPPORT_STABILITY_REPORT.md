# PREPFORD-N — DASHBOARD, BRANDING, AI, SUPPORT & PRODUCTION STABILITY REPORT

**Date:** 2026-12-17
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`
**Branch:** `main`
**Baseline Commit:** `6dadeaa107108836c58661ef00146177c77898b4`

---

## A. Executive Summary

All six objectives of this implementation phase have been implemented, verified through automated checks (`npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`), and verified in a live production browser (`next start` on `http://localhost:3000`):

1. **PrepFord Branding & Favicon:** Identified and replaced the legacy Qlex `src/app/favicon.ico` (which shadowed `public/favicon.ico` in Next.js App Router) with the PrepFord favicon, added `metadataBase` and `manifest: '/manifest.webmanifest'` to `src/app/layout.tsx`, and fixed the stale `/favicons/favicon.png` reference in `src/components/common/SeoHeader.tsx`.
2. **Shared, Pathway-Aware Dashboard Sidebar:** Created `DashboardSidebarContext`, `dashboardNavigation.ts`, and `PrepFordDashboardSidebar`, integrated into both `/dashboards/nclex-rn/layout.tsx` and `/dashboards/nclex-pn/layout.tsx`. Supports RN (`NCLEX_RN`, `programId=8/9`) and PN (`NCLEX_PN`, `programId=6/7`), collapsible desktop layout, accessible mobile drawer, loading skeleton, and fail-closed unresolved state.
3. **PrepFord AI (QuizNurse-Style Next.js Architecture):** Consolidated around the canonical `/api/ai-tutor/chat` Next.js route (with `/api/ai/chat` preserved as a thin compatibility adapter), fixed the Gemini 400 Bad Request caused by duplicate/non-alternating `user`/`model` turns in `orchestrator.ts` and `PrepFordAiDrawer.tsx`, added same-origin CSRF validation, and added one-click Retry on recoverable errors. Zero external `.NET` backend dependency for AI generation.
4. **Message Support (Authenticated Backend Persistence):** Updated `SupportMessagingView.tsx` and `src/lib/support/service.ts` to resolve authenticated learner identity (`guidId` and `email`) via `/api/auth/session` when `LiveBackendUnavailableProvider` is active, normalize both array and paginated `.items` envelopes from `/api/auth/support/message`, fail closed when unauthenticated in production, and reconcile persisted backend conversations after send.
5. **Production Console & Network Stability:** Eliminated the `/nclex-pn/vista/assessment/exams/distinct` RSC 404 in `BackendLearningCatalogue.tsx`, caught `LiveProviderUnavailableError` across `PrepFordWorkspaceNav`, `FrontendDashboardHub`, `ClientNeedsWorkspace`, and `PerformanceIntelligenceWorkspace`, gated verbose service/hook debug logs behind `devLog` (`NODE_ENV !== "production"`), and documented Chrome's CSS preload and lazy-image informational messages.
6. **Verification:** `npm test` (160/160 pass), `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors, 0 warnings), `npm run build` (clean production build of 488 static/dynamic routes), and production browser verification on `http://localhost:3000`. Authenticated RN/PN learner login remains a manual user checkpoint per Section 9.

---

## B. Favicon and Branding

- **Root Cause of Qlex Favicon:** `src/app/favicon.ico` (4,286 bytes, unchanged since initial commit `10644ba`) was served by Next.js App Router at `/favicon.ico`, shadowing `public/favicon.ico` (3,108 bytes, PrepFord logo from `f40b640`). Additionally, `src/components/common/SeoHeader.tsx` referenced `/favicons/favicon.png`.
- **Changes Made:**
  - Replaced `src/app/favicon.ico` with `public/favicon.ico` (verified matching SHA-256).
  - Updated `src/app/layout.tsx` to include `metadataBase: new URL(SITE_URL)`, `manifest: '/manifest.webmanifest'`, and `shortcut: ['/favicon.ico']` alongside `/favicon-16x16.png`, `/favicon-32x32.png`, `/prepford-logo.png`, and `/apple-touch-icon.png`.
  - Updated `src/components/common/SeoHeader.tsx` to reference `/favicon-32x32.png`.
  - Verified `src/app/manifest.ts` serves `"PrepFord NCLEX"` and PrepFord icon assets at `/manifest.webmanifest`.
- **Browser Verification:** Confirmed `GET /favicon.ico` and `GET /manifest.webmanifest` return HTTP 200 OK with PrepFord branding on `http://localhost:3000/`.

---

## C. Shared Dashboard Sidebar

- **Architecture:**
  - `src/components/dashboards/learner/DashboardSidebarContext.tsx`: Manages `mobileOpen` drawer state and desktop `collapsed` state.
  - `src/components/dashboards/learner/dashboardNavigation.ts`: Centralizes `resolveDashboardPathway`, `getPathwayMetadata`, `getDashboardNavGroups`, and `isNavItemActive`.
  - `src/components/dashboards/learner/PrepFordDashboardSidebar.tsx`: Shared responsive sidebar rendered in both `src/app/dashboards/nclex-rn/layout.tsx` and `src/app/dashboards/nclex-pn/layout.tsx`.
  - `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx`: Preserved as the single top sticky header (`K2-LAYOUT-01` compliant), wired to toggle the mobile drawer and stripped of the redundant horizontal nav strip.
- **Pathway & Authorization Handling:**
  - Resolves pathway from authenticated session (`getActiveUser()` or `/api/auth/session` in live mode), supporting `NCLEX_RN` (`programId=8/9`) and `NCLEX_PN` (`programId=6/7`).
  - Displays a loading skeleton while resolving and a fail-closed `"Pathway Unavailable"` card with a link to `/auth/login` when unresolved in production (never silently defaults to RN or PN).
  - Adapts navigation labels (`RN Client Needs` vs `PN Client Needs`), pathway badge (`NCLEX-RN` / `NCLEX-PN`), subscription badge (`Upgrade` when free), PrepFord AI trigger, and Message Support link.
- **Responsive Behavior:** Collapsible sticky sidebar on desktop (`lg:`), accessible modal drawer with backdrop, Escape key handler, close-on-navigation, and body scroll lock on mobile.

---

## D. PrepFord AI

- **Canonical Route & Adapter:**
  - Canonical route: `src/app/api/ai-tutor/chat/route.ts` (`POST /api/ai-tutor/chat`).
  - Compatibility adapter: `src/app/api/ai/chat/route.ts` re-exports `POST` from `/api/ai-tutor/chat` for any legacy callers/tests.
- **Provider & Independence:**
  - Uses `GeminiAiProvider` (`src/lib/ai/geminiProvider.ts`) with server-only `GEMINI_API_KEY` from `.env.local` (never exposed to browser JS).
  - Does **not** call or depend on the external `.NET` backend for AI generation.
- **Root Cause of `/api/ai/chat` 400 Bad Request:**
  - `PrepFordAiDrawer.tsx` appended `userMsg` to `activeConversation.messages` (which starts with an `assistant` greeting) and sent `history` containing both the leading `assistant` turn and the trailing `userMsg`. `orchestrator.ts` then appended `message` again, sending `[model, user, user]` to Gemini `generateContent`, which rejects non-alternating/leading-`model` turn sequences with HTTP 400.
- **Fixes Applied:**
  - `PrepFordAiDrawer.tsx` now calls `/api/ai-tutor/chat`, sends only `priorHistory` (before `userMsg`), and provides a one-click `Retry` button on recoverable errors.
  - `orchestrator.ts` strips leading `model` turns, deduplicates identical trailing `user` turns, and merges consecutive same-role turns before calling `provider.generateContent`.
  - `/api/ai-tutor/chat` enforces same-origin CSRF checks in production, `verifyLearnerSession` in production, `validateNclexPathwayParam`, rate limiting (20 req/min), and Exam Mode integrity locking via `buildGroundedLearningContext`.

---

## E. Message Support

- **Backend Routes Used:** `/api/auth/support/message` (`GET ?fetchtype=relative|distinct|current`, `POST` store, `PUT` update; `DELETE` returns 405) backed by `CastoLineSystemUserHeed`.
- **Fixes Applied:**
  - `SupportMessagingView.tsx` now resolves authenticated learner identity (`guidId` and `email`) from `/api/auth/session` when `getActiveUser()` returns `null` in production, normalizes both `Array` and paginated `.items` responses, displays an explicit error banner if the support server is unreachable in production, and refreshes from the backend after successful persistence.
  - `src/lib/support/service.ts` extracts returned `guidId` on `POST` success and fails closed in production when `email` is missing instead of marking unauthenticated messages as sent.
  - Both `FloatingSupportWidget` and `/vista/support` (`SupportFeedbackWorkspace`) share `SupportMessagingView` for consistent messaging UX.

---

## F. Browser Console and Network Diagnostics

| # | Observation | Classification | Root Cause | Fix / Disposition | Verification |
|---|---|---|---|---|---|
| 1 | `[Intervention] Images loaded lazily...` | Harmless browser informational message | Chrome defers below-the-fold lazy-loaded Next.js `<Image>` elements | No global override applied; preserved standard lazy loading | Observed no broken images on `/`, `/nclex-rn`, `/nclex-pn` |
| 2 | CSS preload warning (`_next/static/css/*.css`) | Framework-generated preload behavior | Zero manual `<link rel="preload">` tags exist in `src/`; Next.js App Router emits CSS preloads automatically | No harmful workaround applied; preserved framework CSS optimization | `git grep preload src/` confirmed zero manual preloads |
| 3 | Production debug logs (`[strataService]`, `Has files?`, `DistinctFetch`, etc.) | Excessive production diagnostics | Unconditional `console.log` calls in `src/lib/services/nexus/*`, `supportService.ts`, `sessionService.ts`, and `src/lib/hooks/nexus/*` | Created `src/lib/utils/devLog.ts` (`NODE_ENV !== "production"`) and gated 82 files | `tsc --noEmit`, `npm run lint`, `npm run build` pass |
| 4 | `GET /nclex-pn/vista/assessment/exams/distinct?_rsc=...` 404 | Application routing defect | `BackendLearningCatalogue.tsx:381` linked to `/dashboards/${dashboardName}/vista/assessment/exams/distinct` instead of `.../distinct/overview` | Updated link to `/dashboards/${dashboardName}/vista/assessment/exams/distinct/overview` | Verified 0 404s on `/nclex-pn` in production browser |
| 5 | `Uncaught (in promise) LiveProviderUnavailableError` (`listNotifications`, `listAttempts`) | Unhandled production provider error | `PrepFordWorkspaceNav`, `FrontendDashboardHub`, `ClientNeedsWorkspace`, `PerformanceIntelligenceWorkspace` called `svc.listNotifications()` / `svc.listAttempts()` without `try/catch` | Caught errors in all 4 components and rendered clean unavailable alerts without fixtures | Verified 0 console errors on `/dashboards/nclex-rn` and `/dashboards/nclex-pn` |
| 6 | `SupportMessage -> RelativeFetch` 200 OK | Working backend response | Authenticated relative-message fetch succeeded | Preserved and enhanced response normalization (`Array` + `.items`) and session resolution | Verified in `SupportMessagingView.tsx` & `tests/` |
| 7 | `POST /api/ai/chat 400 (Bad Request)` | Client/orchestrator contract bug | Duplicate trailing `user` turn + leading `model` turn sent to Gemini; legacy `/api/ai/chat` URL | Consolidated on `/api/ai-tutor/chat`, normalized turn alternation in `orchestrator.ts`, kept `/api/ai/chat` adapter | Verified in `tests/phase-dashboard-branding-ai-support-stability.test.ts` & AI drawer |

---

## G. Regression Testing

- `npm test`: **160/160 passed** (including 5 new tests in `tests/phase-dashboard-branding-ai-support-stability.test.ts`).
- `npx tsc --noEmit`: **Passed (0 errors)**.
- `npm run lint`: **Passed (0 warnings, 0 errors)**.
- `npm run build`: **Passed (488 static/dynamic routes compiled cleanly)**.
- **Production Browser Verification (`http://localhost:3000`):**
  - `/`, `/nclex-rn`, `/nclex-pn`, `/dashboards/nclex-rn`, `/dashboards/nclex-pn`, `/favicon.ico`, `/manifest.webmanifest` all returned HTTP 200 OK with zero 404s and zero uncaught console errors.
  - Authenticated RN and PN dashboard flows require direct user credential entry in the browser (Section 9 checkpoint).

---

## H. Git History and Synchronization

Preserved pre-existing working tree modifications:
- `public/images/illustrations/prepford-empty-recent-activity.png`
- `public/images/illustrations/prepford-pathophysiology-rationales.png`
- `public/images/illustrations/prepford-pn-pathway-card.png`
- `src/components/analytics/AnalyticsCharts.tsx`

Feature-scoped commits and remote synchronization (`origin` and `upstream`) are recorded in Git history.
