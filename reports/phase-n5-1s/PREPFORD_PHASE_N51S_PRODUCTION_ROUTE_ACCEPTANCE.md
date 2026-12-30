# PrepFord Phase N.5.1-S — Production Route Acceptance

**Phase:** N.5.1-S  
**Target Domain:** `https://www.prepford.com`  
**Status:** **FAIL / STALE DEPLOYMENT** (Production still serves pre-N.5 build; approved SHA `23bb413c252f3f47728207c8683182aaff05f1fd` not yet deployed)

---

## 1. Ten New Phase N.5 Routes (Live Production Probe)

| Feature | RN Route | PN Route | Live Status |
|---|---|---|---|
| Cheat Sheets | `/dashboards/nclex-rn/vista/study/cheat-sheets` | `/dashboards/nclex-pn/vista/study/cheat-sheets` | **HTTP 404** (both) |
| Study Schedule | `/dashboards/nclex-rn/vista/study/schedule` | `/dashboards/nclex-pn/vista/study/schedule` | **HTTP 404** (both) |
| Question of the Day | `/dashboards/nclex-rn/vista/study/question-of-the-day` | `/dashboards/nclex-pn/vista/study/question-of-the-day` | **HTTP 404** (both) |
| Case Studies | `/dashboards/nclex-rn/vista/study/case-studies` | `/dashboards/nclex-pn/vista/study/case-studies` | **HTTP 404** (both) |
| Study by Question Type | `/dashboards/nclex-rn/vista/study/question-types` | `/dashboards/nclex-pn/vista/study/question-types` | **HTTP 404** (both) |

All 10 routes are **IMPLEMENTED** & **AUTOMATED VERIFIED** in source (`N5-ROUTES-01` in `npm test`), but **FAIL** on live production until `23bb413c252f3f47728207c8683182aaff05f1fd` is deployed.

---

## 2. Core Experience & Exam Layouts

- `/`, `/nclex-rn`, `/nclex-pn` return **HTTP 200**; `NCLEX-RN-HUB-01` and `NCLEX-PN-HUB-01` passed in `qa:browser`.
- `/dashboards/nclex-rn` and `/dashboards/nclex-pn` return **HTTP 200**, but `RN-DASH-01`..`PN-PARITY-01` and `NCLEX-RN-FC-01`/`NCLEX-PN-FC-01` failed in `qa:browser` due to pre-N.5 markup (`[data-pathway]` and `Reveal Answer` absent).
- 16 exam layouts, learner history, and authenticated study workspace remain **PENDING / BLOCKED** on Vercel deployment and QA identity provisioning.
