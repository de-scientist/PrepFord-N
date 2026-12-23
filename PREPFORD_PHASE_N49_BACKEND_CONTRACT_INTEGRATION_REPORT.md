# PREPFORD — PHASE N.4.9 BACKEND CONTRACT INTEGRATION REPORT

**Date:** 2026-12-23  
**External Shared Backend:** `https://explicitbackend.com` (unmodified per architectural constraint)

## 1. Investigated Contracts & Frontend Corrections
1. **`POST /api/auth/logout` (`src/app/api/auth/logout/route.ts`, `src/lib/services/auth/logoutService.ts`):**
   - Previously forwarded empty `x-casto-line` / `x-casto-badge` strings when unauthenticated, causing backend `400 {"error":"Missing headers"}`.
   - Fixed `logout/route.ts` to fail closed with `401` when `x-casto-line` or `x-casto-badge` is absent, and fixed `logoutService.ts` to skip the backend `POST` when no active session headers exist while still clearing local session cookies.
2. **`GET /api/nexus/dominion/subscription/package` (`src/app/api/nexus/dominion/subscription/package/route.ts`):**
   - Previously omitted `parentTableName` when callers did not supply it, causing backend `400 {"success":false,"message":"Parent Table Name is Required ⚓"}`.
   - Aligned with `subscription/item/route.ts`: validates `parentTableName` against `ALLOWED_PARENT_TABLE_NAMES` and defaults omitted `parentTableName` to `"program"` on `GET`.
   - Updated `useDiscreteDominionSubscriptionPackages` + `useExamAccessGuard` to accept `enabled: !loading && Boolean(user)` so unauthenticated guests do not trigger guaranteed `401` calls.
3. **`GET /api/seek` (`src/app/api/seek/route.ts`):**
   - Added `fetchWithBackendRetry` for idempotent `GET` requests, `redirect: "manual"` + `isRedirectResponse`, and `BackendTransportUnavailableError` -> `503`.
4. **`GET /api/auth/support/message` (`src/app/api/auth/support/message/route.ts`):**
   - Verified `supportService.ts` passes `fetchtype` (`distinct` / `relative` / `current`) on `GET` and `route.ts` forwards query params cleanly; added `fetchWithBackendRetry` for `GET` and `503` mapping on `BackendTransportUnavailableError`.
5. **Assessment & Learning `GET` Routes:**
   - Added `fetchWithBackendRetry` (for `GET` only; never `POST`/`PUT`/`DELETE`), `redirect: "manual"` + `isRedirectResponse`, and `503` on `BackendTransportUnavailableError` across `exam/route.ts`, `assessment/route.ts`, `result/route.ts`, `program/route.ts`, and `subject/route.ts`.

## 2. Verification Status
- **Implemented & Automated-Test Verified:** `N49-BE-01`, `N49-BE-02`, `N49-BE-03` in `tests/phase-n4-9-integration.test.ts`.
- **Authenticated Live Backend Verification:** **BLOCKED** (authorized RN/PN test credentials unavailable in this session).
