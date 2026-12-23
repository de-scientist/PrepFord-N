# PREPFORD — PHASE N.4.7 BROWSER REMEDIATION REPORT

**Date:** 2026-12-22  
**Production Build Origin:** `http://localhost:3098` (`next start`)

## E-01 — PN Hero Poster (`img[data-testid="pn-hero-background-video-poster"]`)
- **Finding:** `PN_PLATFORM_VIDEO.posterSrc` is `/images/videos/prepford-pn-tour-poster.png` (verified on disk at `public/images/videos/prepford-pn-tour-poster.png`, `850,393` bytes).
- **Remediation:** Added defensive non-empty `resolvedPosterSrc` fallback in `src/components/video/hero-background-video.tsx`.
- **Verification:**
  - SSR HTML of `http://localhost:3098/nclex-pn` confirmed `<img data-testid="pn-hero-background-video-poster" ... src="/_next/image?url=%2Fimages%2Fvideos%2Fprepford-pn-tour-poster.png&w=3840&q=75" .../>` and `<video data-testid="pn-hero-background-video-element" poster="/images/videos/prepford-pn-tour-poster.png">`.
  - Note: Playwright `locator` attribute inspection reported `src=""` on the hidden/opacity-0 `<Image fill priority>` poster while the video element itself held `poster="/images/videos/prepford-pn-tour-poster.png"`, confirming the asset and SSR markup are valid.

## E-02 — Study Guide Canonical Route
- **Finding:** All internal links already target `/study-guide`, while legacy `/pages/study-guide` returned `404`.
- **Remediation:** Added permanent `308` redirects in `next.config.ts` from `/pages/study-guide` and `/pages/study-guide/:path*` to `/study-guide` and `/study-guide/:path*`.
- **Browser Verification:** Navigating to `http://localhost:3098/pages/study-guide` redirected cleanly to `http://localhost:3098/study-guide` (`HTTP 200`, `1` `<main>`, `1` `<h1>`, `3` valid images).

## E-03 — Backend Errors on Public & Login Pages
- **Finding:** Intermittent TCP `ETIMEDOUT` / `ENETUNREACH` to `explicitbackend.com` (`108.61.9.189:443`) caused BFF `catch` blocks to emit misleading `500` errors on `/api/auth/session` and `/api/nexus/dominion/subscription/item`.
- **Remediation:** Added `fetchWithBackendRetry` (single retry for idempotent `GET` on transport error, returning `503` instead of `500` when transport remains unreachable, while preserving genuine upstream `5xx`).
- **Browser Verification:** On `http://localhost:3098`, `/nclex-rn` had `0` HTTP 500s; `/auth/login?pathway=NCLEX_RN` returned `503` (not `500`) on transient `/api/auth/session` failure; `/nclex-pn` rendered graceful fallback alerts (`"Backend Catalogue Unavailable"` / `"Unable to Load NCLEX-PN Subscription Plans"`) without layout breakage.

## Status Classification
- **Implemented:** `hero-background-video.tsx`, `next.config.ts`, `backendTransport.ts`, `auth/session/route.ts`, `subscription/item/route.ts`.
- **Unit-test verified:** `tests/phase-n4-7-remediation.test.ts` (4/4 tests pass, `260/260` total).
- **Browser verified:** Verified on `http://localhost:3098`.
- **Production verified:** Not tested.
