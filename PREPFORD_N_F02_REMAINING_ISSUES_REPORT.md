# PREPFORD-N — F-02 REMAINING ISSUES REPORT

**Date:** 2026-12-17  
**Phase:** Phase One — Close Existing F-02 Production Observations  
**F-02 Status:** **OPEN — PARTIALLY VERIFIED**  

---

## 1. Dashboard Pathway Identity (`Pathway Unavailable`)

### Root Cause
1. In live production mode, `LiveBackendUnavailableProvider.getActiveUser()` returns `null`, so `PrepFordDashboardSidebar.tsx` falls back to `GET /api/auth/session`.
2. CastoLine's `/api/castoline/system/user/list/current` endpoint returns HTTP `200` with `{ logged_in: true, data: { id, guidId, email, userName, ... } }`, but does **not** always populate `pathway` or `programId` on the user record.
3. Additionally, `PrepFordDashboardSidebar.tsx` only inspected `data?.data` (not `data?.user` or top-level user fields) and only checked `d.pathway ?? d.programId`. When neither was present, `resolveDashboardPathway()` received `user: null` and `programId: null`, returning `{ status: "unresolved", pathway: null, source: "none" }` and rendering `Pathway Unavailable` even for authenticated learners.

### Fix Applied
- **`src/components/dashboards/learner/dashboardNavigation.ts`:**
  - Added `authenticated?: boolean` to `resolveDashboardPathway`.
  - Preserved fail-closed behavior (`status: "unresolved"`) when unauthenticated in production.
  - Preserved strict identity precedence: if `user?.pathway` or `programId` is explicitly present, it is used and never overridden by the URL slug.
  - When `authenticated === true` (verified via `/api/auth/session` HTTP 200) and the backend user record has no conflicting pathway field, resolves to the validated `routePathwaySlug` (`NCLEX_RN` or `NCLEX_PN`) with `source: "session"`.
- **`src/components/dashboards/learner/PrepFordDashboardSidebar.tsx`:**
  - Normalized `/api/auth/session` envelope parsing across `raw?.user`, `raw?.data`, and top-level user fields.
  - Checked `pathway`, `segment`, `programSegment`, `programGuidId`, and `programId`.
  - Tracked `authenticatedSession` and `sessionPlanStatus` states and passed `authenticated: authenticatedSession` to `resolveDashboardPathway`.

---

## 2. AI Tutor Production `HTTP 400` (`POST /api/ai-tutor/chat`)

### Root Cause
1. In `src/lib/ai/geminiProvider.ts`, any non-429, non-5xx error from `generativelanguage.googleapis.com` (including `400 API_KEY_INVALID`, `401`, `403 PERMISSION_DENIED` from referrer-restricted keys, or `404 NOT_FOUND` on model name) was mapped to `AiProviderError` with HTTP `400` (`UPSTREAM_ERROR`) and the generic message `"Unable to process AI request. Please rephrase and try again."` without server-side diagnostic logging.
2. In `src/components/ai/PrepFordAiDrawer.tsx`, retrying a failed prompt (`sendMessage(lastFailedPrompt)`) appended a duplicate user message bubble to `activeConversation`.

### Fix Applied
- **`src/lib/ai/geminiProvider.ts`:**
  - Added safe server-side error logging (`status`, `googleStatus`, `model`) without ever logging `GEMINI_API_KEY` or request headers.
  - Mapped upstream auth/config/model errors (`401`, `403`, `404`, `PERMISSION_DENIED`, `NOT_FOUND`, or `API key` `INVALID_ARGUMENT`) to `status: 503`, `code: "CONFIG_MISSING"`, `retryable: false` with a safe configuration-unavailable message instead of a misleading `400`.
  - Preserved `400 BAD_REQUEST` for genuine client payload validation errors in `/api/ai-tutor/chat/route.ts`.
- **`src/components/ai/PrepFordAiDrawer.tsx`:**
  - Deduplicated retry attempts when `overrideText` matches the last failed user message in `activeConversation`.

---

## 3. Logout Regression Verification

- Verified `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx` invokes `dynamicLogoutService(isRn ? "nclex-rn" : "nclex-pn", "distinct")`.
- Verified `src/app/(web)/auth/logout/page.tsx` invokes `logout("distinct", "web")` in live mode and `svc.signOut()` in simulated mode.
- Verified `src/lib/services/auth/logoutService.ts` calls `POST /api/auth/logout` with `renderSystemSessionHeaders()` and unconditionally clears session cookies in `finally` via `clearSystemUserSessionCookies()`.
- Verified `src/app/api/auth/logout/route.ts` forwards to `/api/castoline/auth/logout/sessions/distinct` with `redirect: "manual"`.

---

## 4. F-02 PN Lifecycle Completion (External Blocker)

- **Status:** **BLOCKED (External Test Account Dependency)**
- **Verified to date:** PN authentication, session restoration, previous PN assessment retrieval, live question delivery, 10-question free allowance, subscription paywall (`Subscribe`), and backend attempt-limit enforcement (`HTTP 400`).
- **Remaining unverified:** PN answer persistence, PN timer persistence, PN assessment finalization, new PN scoring, and persisted final PN result retrieval.
- **Reason:** Requires an authorized subscribed PN learner account with remaining attempts. Per F-02 rules, F-02 remains **OPEN — PARTIALLY VERIFIED**.
