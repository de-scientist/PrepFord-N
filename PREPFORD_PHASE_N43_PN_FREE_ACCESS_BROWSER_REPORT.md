# PREPFORD-N — PHASE N.4.3 PN FREE ACCESS BROWSER REPORT

**Scope:** Workstream G (Section 10.2 & 10.4, F-02) — NCLEX-PN Local Production Build Browser Verification  
**Date:** 2026-12-22  
**Environment:** Local Production Build (`http://127.0.0.1:3099`, `next start -p 3099`)  
**Branch / Base Commit:** `feature/phase-n43-free-access-entitlements` (from `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)  
**Final Status:** **PARTIAL / F-02 REMAINS OPEN (Local Routes & Reports Verified; Authenticated PN Free/Subscribed Session Requires Interactive Sign-In)**

---

## 1. Browser Checks Executed (Playwright)

- `/dashboards/nclex-pn/vista/learning/subjects/distinct/overview` -> HTTP `200`
- `/dashboards/nclex-pn/vista/assessment/exams/distinct/overview` -> HTTP `200`
- `/dashboards/nclex-pn/vista/assessment/exams/reports/absolute` -> HTTP `200`, `nestedMainCount: 0`, `hasBoltzmann: false`, `hasFalsePagination: false`
- `/web/nclex-pn/vista/exam/generic` -> HTTP `200`
- `/dashboards/nclex-pn/vista/subscriptions/items` -> HTTP `200`

## 2. F-02 & Remaining Blockers

- **F-02 remains OPEN** until independent authenticated PN Free Access (10-question pass) and PN Subscribed lifecycle acceptance are completed with authorized PN test accounts.
