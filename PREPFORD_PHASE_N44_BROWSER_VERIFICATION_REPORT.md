# PREPFORD-N — PHASE N.4.4 BROWSER VERIFICATION REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements`  
**Origin Tested:** `http://localhost:3000` (local Next.js production server `npm run start`)

---

## 1. Local Production Browser Verification Summary

All 12 RN & PN routes were verified in a live browser against `http://localhost:3000`:
- `/dashboards/nclex-rn/vista/learning/subjects/distinct/overview`
- `/dashboards/nclex-rn/vista/assessment/exams/distinct/overview`
- `/dashboards/nclex-rn/vista/assessment/cat`
- `/dashboards/nclex-rn/vista/assessment/rat`
- `/dashboards/nclex-rn/vista/assessment/standalone`
- `/dashboards/nclex-rn/vista/assessment/exams/reports/absolute`
- `/dashboards/nclex-pn/vista/learning/subjects/distinct/overview`
- `/dashboards/nclex-pn/vista/assessment/exams/distinct/overview`
- `/dashboards/nclex-pn/vista/assessment/cat`
- `/dashboards/nclex-pn/vista/assessment/rat`
- `/dashboards/nclex-pn/vista/assessment/standalone`
- `/dashboards/nclex-pn/vista/assessment/exams/reports/absolute`

### Observed Results
- **HTTP & Stability:** All 12 routes returned HTTP 200 with zero uncaught page crashes. Unauthenticated session rendered expected auth-required/guest states (401 on `/api/users/user?fetchtype=current` and `/api/nexus/dominion/subscription/package`) while CAT, RAT, and StandAlone loaded live backend exam catalogs (62 RN exams; 388 PN exams).
- **Viewports & Overflow:** Zero horizontal overflow (`scrollWidth <= innerWidth`) across all 12 routes at `1280x800` and `360x800`, and across 4-viewport spot checks (`1280x800`, `1024x768`, `390x844`, `360x800`).
- **Nested `<main>` Fix Applied:** Browser audit detected `nestedMainCount = 1` on `subjects/distinct/overview` and `exams/distinct/overview` (RN & PN) plus light-cyan `bg-[#ecfaff]` background in dark mode on `exams/distinct/overview`. All 4 pages were updated to use `<div>` instead of nested `<main>` and `dark:bg-slate-950`.
- **Minor Pre-existing UI Notes:** At `360x800`, the PWA install prompt overlapped the bottom-right Support button on RN RAT; some legacy subject/empty-state cards have minor contrast quirks when toggling themes.

## 2. Authenticated & Production Browser Gates

- **Locally browser verified (unauthenticated):** **PASS** (12/12 routes HTTP 200, zero horizontal overflow).
- **Authenticated browser verified (RN Free / RN Subscribed / PN Free / PN Subscribed / F-02):** **BLOCKED** (requires authorized RN & PN learner credentials; user must authenticate directly).
- **Production verified (`https://www.prepford.com`):** **Not applicable** (no deployment authorized in this phase).
