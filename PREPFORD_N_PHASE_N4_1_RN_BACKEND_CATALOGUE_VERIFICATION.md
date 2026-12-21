# PREPFORD-N — PHASE N.4.1 RN BACKEND CATALOGUE VERIFICATION

**Date:** 2026-12-21  
**Environment:** Local production server (`http://localhost:3000`) connected to hosted backend via BFF  
**Pathway:** `NCLEX_RN` (`id: 8`, `guidId: 712cb755-999e-4e87-a6a9-b1cdcf67cda2`, `assessmentId: 7`, `assessmentGuidId: 1068be22-8f41-444e-b794-d504752a1018`, `primaryCourseId: 30`, `primaryCourseGuidId: 7efd419d-8d87-4bd3-b765-08b8acbaa65c`)

---

## 1. Subject Catalogue Verification (B1)

- **BFF Endpoint:** `GET /api/nexus/strata/learning/subject?fetchtype=distinct&identifier=NCLEX_RN&dynamicPage=1&dynamicPerPage=50`
- **Backend-Reported Total (`skewTotal`):** `4`
- **Pages Requested:** `1` (`skewTotalPages: 1`)
- **Records Received / Unique / Valid RN:** `4` / `4` / `4` (`courseGuidId: 7efd419d-8d87-4bd3-b765-08b8acbaa65c`)
- **Duplicates / PN Leakage:** `0`
- **Browser Observation (`/dashboards/nclex-rn`):** Confirmed `4` subjects rendered (`Safe & Effective Care Environment`, `Psychosocial Integrity`, `Physiological Integrity`, `Health Promotion & Maintenance`).

---

## 2. Examination Catalogue Verification (B2)

- **BFF Endpoint:** `GET /api/nexus/strata/assessment/exam?fetchtype=distinct&identifier=NCLEX_RN&dynamicPage=<n>&dynamicPerPage=50`
- **Backend-Reported Total (`skewTotal`):** `74`
- **Pages Requested:** `2` (`skewTotalPages: 2`; Page 1 = `50`, Page 2 = `24`)
- **Records Received / Unique / Valid RN:** `74` / `74` / `74` (`assessmentGuidId: 1068be22-8f41-444e-b794-d504752a1018`)
- **Duplicates / PN Leakage:** `0`
- **Courses Observed (`course?fetchtype=distinct&identifier=NCLEX_RN`):** `4` RN courses (`programGuidId: 712cb755-999e-4e87-a6a9-b1cdcf67cda2`).
- **Search & Filter Support:** Added search and `All` / `Free` / `Subscribed` filtering in `BackendAssessmentCatalog.tsx` operating on the complete retrieved dataset.

---

## 3. Acceptance Status

**PASSED (BFF + Live Backend Catalogue Reconciliation);** authenticated RN dashboard & CAT/StandAlone UI rendering of all 74 exams in the browser requires a working webview host and authorized RN learner session.
