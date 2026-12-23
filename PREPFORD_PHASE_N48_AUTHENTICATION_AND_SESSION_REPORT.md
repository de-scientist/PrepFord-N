# PREPFORD — PHASE N.4.8 AUTHENTICATION AND SESSION REPORT

**Date:** 2026-12-22  

## 1. BFF Route Verification (Code & Unit Tests)
- `src/app/api/auth/session/route.ts`:
  - Uses `fetchWithBackendRetry` for `GET /api/castoline/system/user/list/current`.
  - Handles `3xx` redirects (`logged_in: false`, `200`), `401`/`403` (`logged_in: false`, `200`), preserves upstream `5xx`, and returns `503` on `BackendTransportUnavailableError`.
  - Sanitizes logs (`hasCastoLine`, `hasCastoBadge` booleans only).
- `src/app/api/auth/logout/route.ts`:
  - `POST` only (never retried), rejects unexpected `3xx` redirects (`502`), forwards `x-casto-line`, `x-casto-badge`, and `cookie`.

## 2. Live Probe & Authenticated Acceptance
- **Live Probe (`2026-12-22T13:35:18.442Z`):**
  - `GET /api/castoline/system/user/list/current` -> `ETIMEDOUT fetch failed` (`4259ms`).
  - `POST /api/castoline/auth/logout/sessions/distinct` -> `400 {"error":"Missing headers"}` (`973ms`).
- **Authenticated Sign-In / Return URLs / Session Invalidation:** **BLOCKED** — no authorized RN Free, RN Subscribed, PN Free, or PN Subscribed test accounts are available.
