# PREPFORD-N — PHASE N.4.3 RN FREE ACCESS BROWSER REPORT

**Scope:** Workstream G (Section 10.1 & 10.3) — NCLEX-RN Local Production Build Browser Verification  
**Date:** 2026-12-22  
**Environment:** Local Production Build (`http://127.0.0.1:3099`, `next start -p 3099`)  
**Branch / Base Commit:** `feature/phase-n43-free-access-entitlements` (from `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)  
**Final Status:** **PARTIAL (Local Routes, Reports, Viewports & Dark Mode Verified; Authenticated Free/Subscribed RN Session Requires Interactive Sign-In)**

---

## 1. Browser Checks Executed (Playwright)

- `/dashboards/nclex-rn/vista/learning/subjects/distinct/overview` -> HTTP `200`
- `/dashboards/nclex-rn/vista/assessment/exams/distinct/overview` -> HTTP `200`
- `/dashboards/nclex-rn/vista/assessment/exams/reports/absolute` -> HTTP `200`, `nestedMainCount: 0`, `hasBoltzmann: false`, `hasFalsePagination: false`
- `/web/nclex-rn/vista/exam/generic` -> HTTP `200`
- `/dashboards/nclex-rn/vista/subscriptions/items` -> HTTP `200`
- **Responsive Viewports (`1280x800`, `1024x768`, `390x844`, `360x800`):** `horizontalOverflow: false` across all 4 viewports.
- **Dark Mode:** `document.documentElement.classList.contains("dark")` verified `true`.

## 2. Remaining Blockers

- Live authenticated 10-question RN Free Access and RN Subscribed lifecycle acceptance require interactive browser sign-in with authorized RN test accounts plus the `.NET Castoline` backend 10-question allowance contract.
