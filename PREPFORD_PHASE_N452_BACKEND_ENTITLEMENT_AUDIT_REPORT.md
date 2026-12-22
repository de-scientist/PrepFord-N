# PREPFORD — PHASE N.4.5.2 BACKEND ENTITLEMENT AUDIT REPORT

- **Scope:** Stage F1 — Audit of actual backend entitlement, session, subscription, and Free Access allowance payloads returned by `https://explicitbackend.com` via Next.js BFF routes.
- **Environment:** Local production build (`http://localhost:3097`) + code audit of `src/app/api/auth/session/route.ts`, `src/lib/auth/learnerAuthorization.ts`, `src/lib/learner/freeAccessEntitlement.ts`, `src/app/api/nexus/dominion/subscription/item/route.ts`.
- **Test Account Category:** RN Free, PN Free (live); RN Subscribed, PN Subscribed (blocked).

## Exact Procedure
1. Audited `src/app/api/auth/session/route.ts`, `src/lib/auth/learnerAuthorization.ts`, and `src/lib/learner/freeAccessEntitlement.ts`.
2. Inspected live non-sensitive network responses for `GET /api/users/user?fetchtype=current`, `GET /api/auth/session`, `GET /api/nexus/strata/assessment/exam?fetchtype=live`, and `GET /api/nexus/dominion/subscription/item` during RN Free and PN Free sessions.

## Expected Result
- Backend exposes authoritative learner identity, pathway, subscription state, and `freeAllowance` / `freeQuestionsRemaining` fields.

## Actual Result
- `GET /api/users/user?fetchtype=current` (`https://explicitbackend.com/api/castoline/system/user/list/current` via BFF): Returned HTTP `200` with fields `success`, `message`, `id`, `guidId`, `userName`, `email`, `userType`, `castoLine`, `castoBadge`, `dashboardName`, `role` (`"Learner"`), `profile`, `accesses`, `isActive` (`true`), `isLocked`, `isVerified` (`true`), `roles`, `status` (`"Active"`), `validFrom`, `validUntil`, `grants`.
- **Unavailable fields:** No `freeAllowance`, `freeAccess`, `freeQuestionsLimit`, `freeQuestionsUsed`, or `freeQuestionsRemaining` fields were observed in `/api/users/user?fetchtype=current` or `/api/nexus/strata/assessment/exam?fetchtype=live`.
- `GET /api/auth/session`: Returned `{"logged_in": false}` when fetched without SPA `x-casto-line`/`x-casto-badge` headers, and intermittently returned `500` when `explicitbackend.com` failed.
- `GET /api/nexus/dominion/subscription/item` and `package`: Returned HTTP `500` during live testing.

## Evidence
- `extractBackendFreeAllowance` in `src/lib/learner/freeAccessEntitlement.ts` returns `null` when backend omits allowance fields, causing `usePathwayFreeAccessExam.ts` to fall back to `localStorage` (`prepford_free_access_v1`).
- Live `/api/users/user?fetchtype=current` `200` JSON key inspection in RN Free and PN Free sessions.

## Status
**PARTIALLY BLOCKED** (User identity & role fields verified on RN Free & PN Free; backend `freeAllowance` fields unavailable; subscription item/package endpoints returned `500`; RN/PN Subscribed accounts unavailable).

## Defect References
- `N452-DEF-07`, `N452-DEF-10`, `N452-DEF-11` (backend does not expose authoritative `freeAllowance` fields).

## Remediation
Documented `freeAllowance` absence honestly; frontend preserves `extractBackendFreeAllowance` hook for future backend contract alignment.

## Outstanding Dependencies
Backend `.NET Castoline` owner must expose authoritative `freeAllowance` and fix `dominion/subscription/item` & `package` `500` errors; RN/PN Subscribed accounts needed for active-subscription payload audit.
