# PREPFORD NCLEX — PHASE K.2
# Console & Network Audit Report

**Date:** 2026-12-03

---

## 1. Root-Cause Investigation of Unauthenticated Polling & 500s

Prior to Phase K.2 remediation, live browser sessions emitted noisy console and network errors:
1. **`useCurrentSystemUser` BFF Polling (`GET /api/users/user?fetchtype=current` -> HTTP 401):**
   - Triggered on every public page via `src/app/(web)/includes/navbar/index.tsx`, `src/lib/auth-context.tsx`, and auth/contact forms.
   - Because backend authentication is paused in frontend-only development mode (`getFrontendDataService().isSimulated === true`), every page load emitted `HTTP 401 Unauthorized` + two `console.error` stack entries.
2. **Auth Page Mount Session Checks (`/auth/login`, `/auth/register`):**
   - Called `session.check()` on mount, stalling briefly on `"Checking your clinical session..."` and hitting `/api/auth/session` unnecessarily in frontend-only mode.
3. **Legacy Dashboard `LeftSidebar` & Public Pathway BFF Calls (`HTTP 500`):**
   - Legacy `LeftSidebar` inside RN/PN layouts invoked `strataService` (`Program -> RelativeFetch`, `Course -> DistinctFetch`), causing HTTP 500 errors on `/dashboards/nclex-rn`.
   - `BackendLearningCatalogue` and `SubscriptionItem` on `/nclex-rn` and `/nclex-pn` invoked live `/api/nexus/strata/...` and `/api/nexus/dominion/...` endpoints, emitting HTTP 500s in frontend-only mode.

---

## 2. Smallest Safe Corrections Implemented

- **`src/lib/hooks/users/account/current/useCurrentSystemUser.tsx`:** Checks `getFrontendDataService().isSimulated`. When `true`, skips BFF polling and resolves cleanly to `{ user: null, loading: false, authenticated: false }`. **Security preserved:** does NOT fabricate a backend `SystemUser` session and does NOT weaken any BFF/backend auth check; when `isSimulated === false` (real backend adapter), full `userService("CurrentFetch")` runs unchanged.
- **`src/app/(web)/auth/login/page.tsx` & `register/page.tsx`:** Skip `session.check()` on mount when `getFrontendDataService().isSimulated` is `true`.
- **`src/app/dashboards/nclex-rn/layout.tsx` & `nclex-pn/layout.tsx`:** Removed legacy `LeftSidebar`, `RightSidebar`, and duplicate `Navbar`.
- **`src/components/catalogue/BackendLearningCatalogue.tsx` & `src/app/(web)/pages/subscription/item/SubscriptionItem.tsx`:** Guard live BFF hooks behind `!getFrontendDataService().isSimulated`, rendering clean Dev Mode previews from `getFrontendDataService()`.

---

## 3. Post-Remediation Live Playwright Audit Results (75 Viewport × Route Loads)

| Metric | Observed Result |
|---|---|
| HTTP 4xx / 5xx Network Responses | **0 (`BAD_RESPONSES: none`)** |
| Browser Console Errors | **0 (`CONSOLE_ERRORS: none`)** |
| Uncaught Page Errors (`pageerror`) | **0 (`PAGE_ERRORS: 0`)** |
| Requests to `explicitbackend.com` or live backend APIs | **0** (verified via `git grep` + Playwright request listener) |
| External Hosts Observed | `purecatamphetamine.github.io` only (country flag SVGs from `react-phone-number-input` on `/auth/register`) |

---

## 4. Verdict

**PASS** — Clean console and zero unintended backend requests verified across the entire application.
