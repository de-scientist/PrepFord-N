# PREPFORD — PHASE N.4.5 AUTHENTICATION BRAND REMEDIATION REPORT

**Date:** 2026-12-22  
**Workstream:** E — Remove Qlex Branding and Components from PrepFord Authentication

---

## 1. Root Cause

When a signed-out learner on `/dashboards/nclex-rn` or `/dashboards/nclex-pn` triggered Sign In via `DashboardsAccessGate` or `useExamAccessGuard`, they were routed to `/dashboards/nclex-rn/auth/login` or `/dashboards/nclex-pn/auth/login`. Those two route files still contained the legacy Castoline/Qlex split-card login page (`// SkewLine\castoline\src\app\web\(auth)\login\page.tsx`, `/web/auth/login/loginFoto.jpg`, `shimmer` gradient). Additionally, `nclex-rn/auth/logout/page.tsx` and `nclex-pn/auth/logout/page.tsx` used legacy `indigo-100/purple-100/cyan-100` gradients and `/web/auth/login/loginFoto.jpg`.

## 2. Remediation Implemented

1. **Created Shared PrepFord Login Component (`src/components/auth/PrepFordLoginForm.tsx`):**
   - Uses `AuthSplitLayout`, PrepFord logo/palette (`#0A6265`, `#193B42`, `#142B4A`, `#F1F6F4`, `#C58B43`), NCLEX-RN / NCLEX-PN pathway selector, `resolveSafeReturnPath`, and `resolvePostLoginDestination` (preventing open redirects).
2. **Replaced Dashboard Login Pages:**
   - `src/app/dashboards/nclex-rn/auth/login/page.tsx` now renders `<PrepFordLoginForm defaultPathway="NCLEX_RN" />`.
   - `src/app/dashboards/nclex-pn/auth/login/page.tsx` now renders `<PrepFordLoginForm defaultPathway="NCLEX_PN" />`.
3. **Updated Guard & Sidebar Return URLs:**
   - `DashboardsAccessGate.tsx`, `useExamAccessGuard.tsx`, `PrepFordDashboardSidebar.tsx`, and `PrepFordWorkspaceNav.tsx` now route Sign In to `/auth/login?next=<encodedCurrentPath>&pathway=<NCLEX_RN|NCLEX_PN>`.
4. **Rebranded Dashboard Logout Pages:**
   - Updated `src/app/dashboards/nclex-rn/auth/logout/page.tsx` and `src/app/dashboards/nclex-pn/auth/logout/page.tsx` to PrepFord teal branding, `/images/illustrations/prepford-landing-hero.png`, and `/auth/login?pathway=...&next=...`.

## 3. Verification Status

- **Implemented:** Yes.
- **Automated-test verified:** Yes (`tests/phase-n4-5-remediation.test.ts` and `tests/login-pathway-selection.test.ts`).
- **Locally browser verified:** Pending final production-mode Playwright run.
- **Authenticated browser verified:** Blocked (requires authorized RN/PN test accounts).
- **Production verified:** Not applicable.
