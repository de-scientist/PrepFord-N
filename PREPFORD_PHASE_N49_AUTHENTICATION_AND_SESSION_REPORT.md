# PREPFORD — PHASE N.4.9 AUTHENTICATION AND SESSION REPORT

**Date:** 2026-12-23

## 1. Session & Logout Hardening
- **`/api/auth/session`:** Uses `fetchWithBackendRetry`, handles 3xx/401/403 as `{ logged_in: false }` (`200`), preserves `5xx`, and returns `503` on `BackendTransportUnavailableError`.
- **`/api/auth/logout` & `logoutService.ts`:**
  - `logout/route.ts` rejects unauthenticated calls missing `x-casto-line` or `x-casto-badge` with `401` rather than sending empty headers to `explicitbackend.com`.
  - `logoutService.ts` skips `POST /api/auth/logout` when no active session headers are present and clears local session cookies cleanly.
- **`/auth/login` (Browser Verified):**
  - Renders NCLEX-RN / NCLEX-PN radiogroup, preserves `next` return URLs across pathway toggles, and auto-selects pathway when `next` targets `/dashboards/nclex-pn`.

## 2. Verification Status
- **Automated-Test Verified:** `LJ-01`, `Login pathway` suite, `N49-BE-01`, `N49-SUB-01`.
- **Public Browser Verified:** `/auth/login` across 4 viewports.
- **Authenticated Login/Logout/Session Acceptance:** **BLOCKED** (authorized test credentials unavailable).
