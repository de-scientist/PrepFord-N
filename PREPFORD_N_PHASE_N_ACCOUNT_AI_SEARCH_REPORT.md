# PREPFORD-N — PHASE N ACCOUNT, AI TUTOR & SHARED SEARCH REPORT

**Date:** 2026-12-18  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  

---

## 1. Account, Profile, Session & Logout (Phase 4)

- **Inspected:** [AccountIdentityMenu.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/account/AccountIdentityMenu.tsx), [ProfileSecurityWorkspace.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/account/ProfileSecurityWorkspace.tsx), [PrepFordWorkspaceNav.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/dashboards/learner/PrepFordWorkspaceNav.tsx), [logoutService.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/services/auth/logoutService.ts), [src/app/api/auth/logout/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/auth/logout/route.ts), [learnerAuthorization.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/auth/learnerAuthorization.ts)
- **Findings:**
  - `AccountIdentityMenu` supports avatar image fallback, `deriveAccountInitials`, Escape-key and outside-click dismissal, keyboard navigation, and explicit `router.push(item.href)` for `#settings` / `#preferences` / password routes.
  - `ProfileSecurityWorkspace` handles `#settings` and `#preferences` hash tabs, wraps async loads in `try/catch/finally`, and renders `ErrorState` / `EmptyState`.
  - `verifyLearnerSession` enforces a `10_000ms` abort timeout and 1 transient `502-504`/network retry while failing closed (`401`/`403`) on invalid or unauthorized responses.
  - `dynamicLogoutService` calls `POST /api/auth/logout` (forwarding to `/api/castoline/auth/logout/sessions/distinct`) and clears session cookies in `finally`, followed by `window.location.assign("/auth/login")` in `PrepFordWorkspaceNav`.
- **Status:** IMPLEMENTED + AUTOMATED TEST PASSED (Live authenticated cookie clearing & profile navigation remain **PARTIALLY VERIFIED** pending interactive authenticated browser run).

---

## 2. AI Tutor Reliability (Phase 5)

- **Inspected:** [geminiProvider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/ai/geminiProvider.ts), [src/app/api/ai-tutor/chat/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/ai-tutor/chat/route.ts)
- **Findings:**
  - `GeminiAiProvider` keeps `GEMINI_API_KEY` strictly server-side (`import "server-only"`), fails closed with `503 CONFIG_MISSING` if unset, enforces a `25_000ms` timeout and up to `2` retries on retryable errors, and defaults to `gemini-3-flash-preview` (overridable via `PREPFORD_GEMINI_MODEL`).
  - `/api/ai-tutor/chat` enforces same-origin in production, IP rate limiting (20 req/60s), `validateNclexPathwayParam`, `verifyLearnerSession`, and `PATHWAY_MISMATCH` (`403`) when learner pathway conflicts with requested pathway.
  - **Production Dependency:** Ensure `PREPFORD_GEMINI_MODEL` in production environment variables (if set) is not pinned to `gemini-2.5-flash`.
- **Status:** IMPLEMENTED + AUTOMATED TEST PASSED (Live authenticated `/api/ai-tutor/chat` generation in production remains **NOT VERIFIED** without authenticated session).

---

## 3. Shared Global Search & Cross-Product Brand Isolation (Phase 6)

- **Inspected:** [seekBrandConfig.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/search/seekBrandConfig.ts), [SeekResultCard.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/search/SeekResultCard.tsx), [SeekModal.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/common/modals/seek/SeekModal.tsx), [src/app/(web)/pages/seek/page.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/(web)/pages/seek/page.tsx), [src/app/api/seek/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/seek/route.ts), and `C:\Users\gitau\Documents\Nurvia-Prep\src\components\common\modals\seek\SeekModal.tsx`
- **Findings:**
  - PrepFord uses `PREPFORD_SEEK_THEME` (`#0A6265`, `#193B42`, `#F1F6F4`) and QuizNurse uses `QUIZNURSE_SEEK_THEME` (`indigo-600`, `indigo-50`) without cross-contamination.
  - `SeekModal`, `pages/seek`, and `PrepFordWorkspaceNav` share `SeekResultCard` and `seekBrandConfig`, preserving live search, suggestions, history, clear/close, mode selection, share/copy, and RN/PN pathway-scoped destinations.
  - In `Nurvia-Prep`, QuizNurse retains its own `SeekModal.tsx` and `/api/seek` integration.
- **Status:** IMPLEMENTED + AUTOMATED TEST PASSED (Live browser verification of `/pages/seek` on both domains reported in Browser/Production report).
