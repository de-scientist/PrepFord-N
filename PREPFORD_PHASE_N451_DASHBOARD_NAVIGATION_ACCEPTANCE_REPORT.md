# PREPFORD — PHASE N.4.5.1 DASHBOARD NAVIGATION ACCEPTANCE REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements` (`abe2dd3`)

---

## 1. Control Inventory (Unauthenticated Production Build + Code Audit)

| Control / Item | Destination / Action | Auth Required | Pathway Preserved | Status |
|---|---|---|---|---|
| Workspace Nav: Sign In CTA (RN) | `/auth/login?next=%2Fdashboards%2Fnclex-rn&pathway=NCLEX_RN` | No | Yes (`NCLEX_RN`) | **Pass** (Browser verified) |
| Workspace Nav: Sign In CTA (PN) | `/auth/login?next=%2Fdashboards%2Fnclex-pn&pathway=NCLEX_PN` | No | Yes (`NCLEX_PN`) | **Pass** (Browser verified) |
| Workspace Nav: Message Support (RN/PN) | `/dashboards/{slug}/vista/support` | Yes | Yes | **Pass** (Browser link verified) |
| Workspace Nav: Global Search button | Opens `SeekModal` | Partial (history 200, search prompts sign-in) | Yes | **Pass** (Browser verified) |
| Workspace Nav: PrepFord AI trigger | Opens `PrepFordAiDrawer` | Yes for chat API (401 unauth) | Yes | **Pass** (Browser verified) |
| Access Gate: Sign In CTA (RN/PN) | `/auth/login?next=...&pathway=...` | No | Yes | **Pass** (Browser verified) |
| Sidebar destinations (`getDashboardNavGroups`) | `${base}/vista/*` routes | Yes | Yes | **Blocked** (Authenticated click-through blocked without test accounts; routes verified in Next.js build 488/488) |
| Dashboard quick actions & cards (`FrontendDashboardHub`) | `${base}/vista/*` & AI drawer | Yes | Yes | **Blocked** (Authenticated click-through blocked without test accounts) |
| Profile / Account menu & Sign Out | `AccountIdentityMenu` -> `${base}/vista/profile`, `dynamicLogoutService` | Yes | Yes | **Blocked** (Authenticated click-through blocked without test accounts) |

## 2. Verification Classification

- **Implemented:** Yes.
- **Automated-test verified:** Yes (`npm test`, 243/243; `npm run build`, 488/488).
- **Browser verified:** Partial — unauthenticated shell, Sign In CTAs, Support link, Search trigger, and PrepFord AI trigger verified on `http://localhost:3096` with zero legacy branding.
- **Authenticated verified:** **BLOCKED** — requires authorized RN and PN test accounts to click authenticated sidebar/card controls.
- **Backend verified:** **BLOCKED**.
- **Production verified:** Not deployed.
- **Blocked:** Authenticated sidebar, dashboard card, and profile/sign-out click-through.
- **Not tested:** Live authenticated dashboard interactions.
