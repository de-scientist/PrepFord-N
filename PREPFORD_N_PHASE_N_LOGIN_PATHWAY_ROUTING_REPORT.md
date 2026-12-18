# PREPFORD-N — PHASE N LOGIN PATHWAY ROUTING REPORT

**Date:** 2026-12-18  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Classification:** IMPLEMENTED + AUTOMATED TEST PASSED (Live authenticated browser RN/PN login & dashboard landing remain **BLOCKED / NOT VERIFIED** without interactive credentials & healthy browser bridge)

---

## 1. Inspected Implementation

- [src/app/(web)/auth/login/page.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/(web)/auth/login/page.tsx)
- [src/lib/auth/authValidation.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/auth/authValidation.ts) (`resolvePostLoginDestination`, `resolveSafeReturnPath`)
- [src/components/dashboards/learner/dashboardNavigation.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/dashboards/learner/dashboardNavigation.ts) (`resolveDashboardPathway`)
- [src/components/dashboards/learner/PrepFordDashboardSidebar.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/dashboards/learner/PrepFordDashboardSidebar.tsx)
- [src/components/dashboards/learner/PrepFordWorkspaceNav.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/dashboards/learner/PrepFordWorkspaceNav.tsx)
- [src/lib/frontend-data/liveBackendProvider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/liveBackendProvider.ts)
- [src/app/api/auth/login/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/auth/login/route.ts)
- [src/app/api/auth/session/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/auth/session/route.ts)

---

## 2. Routing & Identity Verification Findings

1. **Direct RN & PN Post-Login Routing (`resolvePostLoginDestination`):**
   - `NCLEX_RN` selection resolves directly to `/dashboards/nclex-rn` (skipping `/pages/entrance`).
   - `NCLEX_PN` selection resolves directly to `/dashboards/nclex-pn` (skipping `/pages/entrance`).
   - Authoritative backend `entitledPathways` / `pathways` / `programs` or single `pathway` / `segment` / `programSegment` / `programGuidId` / `programId` overrides untrusted client selection when they conflict, failing closed with an explicit error message and authorized destination.
   - Unverified sessions (`logged_in !== true` and no `userRecord`) fail closed (`allowed: false`).
   - Open redirects (`//...`, `/\...`, `/auth/login`, `/auth/register`) are rejected by `resolveSafeReturnPath`.

2. **Confirmed Defect Remediated — Live Sidebar Pathway Defaulting to RN on PN Dashboard:**
   - **Observed Behavior:** `LiveBackendProvider.getActiveUser()` in [liveBackendProvider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/liveBackendProvider.ts) only checked `raw.pathway ?? raw.segment ?? raw.programSegment` (omitting `raw.programGuidId` / `raw.programId`) and defaulted to `"NCLEX_RN"` when absent. `PrepFordDashboardSidebar` then passed `activeUser.pathway` (`"NCLEX_RN"`) into `resolveDashboardPathway(...)`, overriding `routePathwaySlug: "nclex-pn"` and rendering RN sidebar links inside `/dashboards/nclex-pn`.
   - **Fix Applied:** Added optional `declaredPathway?: NclexPathwayId | null` on `FrontendUserProfile` in [types.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/types.ts), resolved `declaredPathway` in `LiveBackendProvider.getActiveUser()` without fabricating a default when absent, and updated [PrepFordDashboardSidebar.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/dashboards/learner/PrepFordDashboardSidebar.tsx) to pass `activeUser.declaredPathway ?? null` in live mode so `resolveDashboardPathway` resolves `/dashboards/nclex-pn` to `NCLEX_PN` when the backend user record does not pin a single pathway.

3. **Remaining Verification Gap:**
   - Live authenticated RN and PN logins in a real browser against `https://www.prepford.com` (capturing redacted `/api/auth/session` payloads and confirming zero `Pathway Unavailable` flash) require authorized RN and PN test credentials entered directly in the browser.
