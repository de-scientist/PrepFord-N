# PHASE N.4.10 — INITIAL BASELINE AUDIT

**Date:** 2026-12-23  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Expected Baseline (`main`):** `f8b112a9d2e61d0623dadeb62db3bef3701eb670`

## 1. Git & Remote State at Phase Start
- **Local Branch:** `main`
- **Local `main` HEAD:** `f8b112a9d2e61d0623dadeb62db3bef3701eb670` (exact match with expected N.4.9 baseline)
- **`origin/main` SHA:** `f8b112a9d2e61d0623dadeb62db3bef3701eb670`
- **`upstream/main` SHA:** `f8b112a9d2e61d0623dadeb62db3bef3701eb670`
- **Baseline Ancestor Check:** `git merge-base --is-ancestor f8b112a9d2e61d0623dadeb62db3bef3701eb670 main` exited `0` (verified ancestor).
- **Working-Tree Status:** Clean (`## main...upstream/main`, zero uncommitted or untracked files).
- **Existing Local Branches:** `main`, `docs/prepford-phase1-records`, `feature/phase-n43-free-access-entitlements`, `release/phase-n6-consolidation`, `release/prepford-phase-d-security-hardening`.

## 2. QA Credential Availability Audit
- `.env.local` was inspected (variable names only; values never printed or modified).
- `PREPFORD_QA_RN_EMAIL`, `PREPFORD_QA_RN_PASSWORD`, `PREPFORD_QA_PN_EMAIL`, and `PREPFORD_QA_PN_PASSWORD` are not configured in `.env.local`.
- **Impact:** Authenticated E2E acceptance scenarios (B1–B4) cannot be executed in this session and are classified as **BLOCKED** pending authorized QA credentials.

## 3. Root-Cause Audit of the Three Production UX Observations
1. **A1 (`/nclex-rn` hero poster `src=""`):**
   - `HeroBackgroundVideo` (`src/components/video/hero-background-video.tsx`) and `ProductVideoPlayer` (`src/components/video/product-video-player.tsx`) lacked an `onError` fallback if `posterSrc` failed to load, and `ProductVideoPlayer` passed raw `video.posterSrc` directly without trimming/fallback.
2. **A2 (`/` dark-mode navbar contrast on `#142033`):**
   - `src/app/(web)/includes/navbar/index.tsx` uses `bg-card` (`#142033` in dark mode). Top-level links used `text-foreground` (`#F8FAFC`), while hover/active states used `text-secondary` (`#14B8A6`) without `hover:bg-muted/60` on `Link` elements and without `ring-offset-card` on `focus-visible:ring-offset-2`.
3. **A3 (`/dashboards/nclex-rn` unauthenticated Sign-In navigation):**
   - Live Playwright inspection against production confirmed that clicking `Sign In` (`data-testid="workspace-signin-link"`) or `Candidate Sign In` triggered a Next.js `_rsc` fetch (`200 OK`) for `/auth/login?next=%2Fdashboards%2Fnclex-rn&pathway=NCLEX_RN`, but `window.location` remained on `/dashboards/nclex-rn`.
   - **Root Cause:** `PrepFordAiContext.tsx` passed an un-memoized `value={{ ... }}` object literal to `PrepFordAiContext.Provider` and unconditionally created a new `pageContext` object in `setPageContext`. `FrontendDashboardHub.tsx` (and 5 sibling workspaces) depended on `ai` in `useEffect` calling `ai.setPageContext(...)`, creating an infinite React re-render loop that starved Next.js App Router concurrent `<Link>` transitions.
4. **Additional Finding (Workstream D4):**
   - Auditing all 16 RN/PN exam layouts revealed that 7 PN exam layouts (`atlas`, `cascade`, `classic`, `glacial`, `orbit`, `pulse`, `zen`) and their `StickyFooter.tsx` partials still contained the `/dashboards/nalex-pn/...` typo instead of `/dashboards/nclex-pn/...`.
