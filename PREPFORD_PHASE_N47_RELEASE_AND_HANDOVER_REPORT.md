# PREPFORD — PHASE N.4.7 RELEASE AND HANDOVER REPORT

**Date:** 2026-12-22  
**Phase N.4.7 Overall Status:** **B. FRONTEND/BFF REMEDIATION, BUILD & PUBLIC BROWSER VERIFICATION COMPLETE — MERGE TO `main` BLOCKED BY BACKEND & AUTHENTICATED GATES**

## Summary
- **Implemented & Verified:**
  - `E-01`: Defensive poster fallback in `hero-background-video.tsx`; SSR HTML and disk asset verified for `pn-hero-background-video-poster`.
  - `E-02`: Permanent `308` redirects from `/pages/study-guide` and `/pages/study-guide/:path*` to canonical `/study-guide` in `next.config.ts`; verified in browser (`HTTP 200`).
  - `E-03`: Idempotent `GET` transport retry & `503` classification in `backendTransport.ts`, `auth/session/route.ts`, and `subscription/item/route.ts`.
  - `tests/phase-n4-7-remediation.test.ts`: 4 new regression tests (`260/260` total tests passing).
  - `npm run lint`: `0` errors, `0` warnings.
  - `npm run build`: `488/488` static pages, integrated TypeScript check passed.
  - Public/auth 4-viewport responsive & accessibility sweep on `http://localhost:3098` passed (`0` overflows, `1` `<main>`, `1` `<h1>`, `0` legacy brand leaks, Light/Dark theme toggle verified).
- **Blocked / Not Merged:**
  - `main` (`6654d1576d1cb2cb288454416eb3b085f6aa1fdf`) was **not** merged and production (`https://www.prepford.com`) was **not** deployed because mandatory gates remain **BLOCKED**:
    1. `BE-01` (`N452-DEF-11`): `.NET Castoline` (`explicitbackend.com`) server-side `freeAllowance` enforcement is missing.
    2. `BE-02`..`BE-07`: `.NET Castoline` upstream `500`s (`logout`, `subscription/*`, `seek?fetchtype=history`, RN `support/message`) and intermittent TCP `ETIMEDOUT` (`108.61.9.189:443`) require backend-owner remediation.
    3. Four-account live authenticated acceptance (`RN Free`, `RN Subscribed`, `PN Free`, `PN Subscribed`) is **Blocked** (authorized test credentials unavailable).

## Required Owner & Backend Actions to Unblock Merge
1. **Backend Owner (`.NET Castoline` / `explicitbackend.com`):**
   - Implement learner-scoped, RN/PN pathway-scoped `freeAllowance` server-side enforcement (`BE-01` / `N452-DEF-11`), or approve an explicit written release disposition.
   - Stabilize upstream `500`s and TCP reachability on `explicitbackend.com` (`108.61.9.189:443`).
2. **Release Owner:**
   - Provide authorized **RN Free**, **RN Subscribed**, **PN Free**, and **PN Subscribed** test credentials for live authenticated acceptance.
   - Once all 16 gates pass, merge `feature/phase-n43-free-access-entitlements` into `main` (which may trigger automatic production deployment to `https://www.prepford.com`) and run post-deploy production verification.
