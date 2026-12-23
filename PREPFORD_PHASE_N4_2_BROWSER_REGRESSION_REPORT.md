# PREPFORD-N — PHASE N.4.2 BROWSER REGRESSION REPORT

**Date:** 2026-12-21 / 2026-12-22  
**Environment:** Local (`http://localhost:3100`) & Production (`https://www.prepford.com`)  
**Final Gate Status:** **PASS (Public Routes) / PARTIAL (Authenticated Dashboard)**

---

## 1. Public & Responsive/Theme Regression (Production & Local)

- All 10 public routes (`/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/pages/subscriptions`, `/pages/faqs`, `/study-guide/medical-surgical/cardiovascular-disorders`, `/study-guide/pharmacology/critical-antidotes`, `/auth/login`, `/auth/register`) passed at `1280x800`, `1024x768`, `390x844`, `360x800`, and `dark-1280x800` with zero horizontal overflow, zero page errors, valid JSON-LD, and zero `(0)` counts.

## 2. Authenticated RN Browser Findings (Production)

- **Dashboard (`/dashboards/nclex-rn`):** No footer/support-widget overlap (`Help & FAQs` vs `Support` button clear).
- **Reports (`/vista/assessment/exams/reports/absolute` — `N42-DEF-05`):** Pagination `Prior`/`Next` buttons occluded by fixed bottom bar / `Support` button; nested `<main>` landmarks; `Page 1 of 17` shown despite `0 Total Reports`.
- **Entitlement Modal (`N42-DEF-04`):** `Launch CAT` triggered HTTP `404` on `/dashboards/lpn-nursing?_rsc=...` and displayed contradictory subscription lines.
