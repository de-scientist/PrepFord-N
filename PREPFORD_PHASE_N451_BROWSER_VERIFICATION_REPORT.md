# PREPFORD — PHASE N.4.5.1 BROWSER VERIFICATION REPORT

**Date:** 2026-12-22  
**Target:** Local production build (`npx next start -p 3096`, `http://localhost:3096`)  
**Browser:** Headless Chromium (`playwright-core` via Microsoft Edge channel)  
**Branch:** `feature/phase-n43-free-access-entitlements` (`abe2dd3`)

---

## 1. Responsive & Theme Matrix (24 Combinations)

Routes tested: `/`, `/dashboards/nclex-rn/auth/login`, `/dashboards/nclex-pn/auth/login`  
Viewports tested: `1280×800`, `1024×768`, `390×844`, `360×800`  
Themes tested: `light` and `dark`

- **Horizontal overflow (`scrollWidth > innerWidth`):** `0/24` combinations had overflow (`PASS`).
- **Broken images (`naturalWidth === 0`):** `0/24` combinations (`PASS`).
- **Legacy branding (`qlex|quiznurse|castoline`):** `0/24` combinations (`PASS`).
- **Uncaught page errors (`pageerror`):** `0/24` combinations (`PASS`).
- **Console errors:** Only expected unauthenticated `401 (Unauthorized)` responses from `/api/users/user?fetchtype=current` (`useCurrentSystemUser` checking session state while signed out). Zero CSS preload warnings.

## 2. Interactive & Route Checks (1280×800)

- **Homepage (`/`):** PrepFord branding present, `/auth/support` navbar link present, `Open PrepFord Support` (`FloatingSupportWidget`) present.
- **RN & PN Login (`/dashboards/nclex-rn/auth/login`, `/dashboards/nclex-pn/auth/login`, `/auth/login?next=https://evil.com&pathway=NCLEX_RN`):** Email/password inputs and NCLEX-RN / NCLEX-PN selector present, zero legacy branding.
- **Support (`/auth/support`):** Support form rendered, zero legacy branding.
- **RN & PN Dashboards (unauthenticated):** Sign In links preserve `?next=%2Fdashboards%2Fnclex-rn&pathway=NCLEX_RN` and `?next=%2Fdashboards%2Fnclex-pn&pathway=NCLEX_PN`; Message Support links point to `/dashboards/{slug}/vista/support`; Global Search modal opens, calls `/api/seek?fetchtype=history` (`200`), shows sign-in prompt, and closes on `Escape`; PrepFord AI drawer opens, calls `/api/ai-tutor/chat` (`401` unauthenticated), and closes on `Escape`.
- **Unauthenticated Exam (`/web/nclex-rn/vista/exam/generic`):** Displays PrepFord logo, zero legacy branding, and `No Exam Data Found` (`0 Questions`) without leaking questions or answers.

## 3. Verification Classification

- **Implemented:** Yes.
- **Automated-test verified:** N/A (browser verification).
- **Browser verified:** **PASS** for all public, unauthenticated, responsive (`1280×800`, `1024×768`, `390×844`, `360×800`), light/dark mode, and branding checks on local production build.
- **Authenticated verified:** **BLOCKED** (requires authorized RN and PN test accounts).
- **Backend verified:** Partial (`/api/seek?fetchtype=history` `200`, `/api/ai-tutor/chat` `401` unauth, `/api/users/user?fetchtype=current` `401` unauth).
- **Production verified:** Not deployed (`https://www.prepford.com` not modified).
- **Blocked:** Authenticated RN/PN browser journeys.
- **Not tested:** Live authenticated browser flows.
