# PREPFORD-N — PHASE K.1
# Browser & Responsive QA Report

**Date:** 2026-12-02
**Target Server:** `next start -p 3011` (Production build, 461/461 pages)
**Browser Engine:** Headless Chromium via `playwright-core`

---

## 1. Live Production Browser Acceptance Summary

| Verification Gate | Result | Evidence |
|---|---|---|
| Core Learner & Public Routes (25 routes) | **PASS (25/25)** | All 25 routes returned HTTP `200`, rendered `PrepFord NCLEX` in `<title>`, had **0 broken logos**, **0 occurrences** of "All Nursing Programs", and **0 occurrences** of "Admin Console" |
| Admin Route Removal (`/dashboards/admin`) | **PASS (HTTP 404)** | Verified HTTP `404` in live production server |
| SEO Endpoints (`/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`) | **PASS (All HTTP 200)** | `robots.txt` disallows `/dashboards/` and `/auth/`; `sitemap.xml` includes `/nclex-rn` & `/nclex-pn` and excludes `/dashboards/` |
| Uncaught Runtime Page Errors (`pageerror`) | **PASS (0 errors)** | Zero uncaught JavaScript exceptions across all 65 route/viewport loads |
| Responsive Horizontal Overflow (`360px`, `390px`, `768px`, `1280px`, `1440px`) | **PASS (40/40)** | Zero horizontal overflow (`scrollWidth - clientWidth <= 2px`) across all 8 key routes at all 5 required viewport widths |

---

## 2. Responsive Matrix Tested (40/40 PASS)

Viewports verified: `360x800` (mobile), `390x844` (mobile), `768x1024` (tablet), `1280x800` (desktop), `1440x900` (desktop).

Routes verified at every viewport:
- `/` (Public Landing Page)
- `/nclex-rn` (NCLEX-RN Public Pathway)
- `/nclex-pn` (NCLEX-PN Public Pathway)
- `/auth/login` (Full-Page Split Auth)
- `/dashboards/nclex-rn` (RN Dashboard)
- `/dashboards/nclex-pn` (PN Dashboard)
- `/dashboards/nclex-rn/vista/assessment/cat` (CAT Assessment Workspace)
- `/dashboards/nclex-rn/vista/study/hub` (Study Library Workspace)

---

## 3. Documented Non-Critical Observation

- Legacy dashboard chrome hooks (`useCurrentSystemUser` in `Navbar.tsx` / `UserDropdown.tsx`) emit expected `401 Unauthorized` console logs when calling `/api/users/user?fetchtype=current` without a live backend session cookie. This is the intended fail-closed security behavior from Phase J while backend authentication is paused; it causes zero `pageerror` exceptions and does not affect learner workspace interactivity.
