# PREPFORD-N — PHASE N.4.1 PN BACKEND CATALOGUE VERIFICATION

**Date:** 2026-12-21  
**Environment:** Local production server (`http://localhost:3000`) connected to hosted backend via BFF  
**Pathway:** `NCLEX_PN` (`id: 7`, `guidId: f003919e-7865-4219-9948-559bc1b82d53`, `assessmentId: 6`, `assessmentGuidId: c517e71d-f2d6-43ad-b495-9449aa2ed163`, `primaryCourseId: 40`, `primaryCourseGuidId: 6be437ca-8cc9-4908-bb67-bbe3392a793d`)

---

## 1. Subject Catalogue Verification (C1)

- **BFF Endpoint:** `GET /api/nexus/strata/learning/subject?fetchtype=distinct&identifier=NCLEX_PN&dynamicPage=1&dynamicPerPage=50`
- **Backend-Reported Total (`skewTotal`):** `3`
- **Pages Requested:** `1` (`skewTotalPages: 1`)
- **Records Received / Unique / Valid PN:** `3` / `3` / `3` (`courseGuidId: 6be437ca-8cc9-4908-bb67-bbe3392a793d`)
- **Duplicates / RN Leakage:** `0`

---

## 2. Examination Catalogue Verification (C2)

- **BFF Endpoint:** `GET /api/nexus/strata/assessment/exam?fetchtype=distinct&identifier=NCLEX_PN&dynamicPage=<n>&dynamicPerPage=50`
- **Backend-Reported Total (`skewTotal`):** `388`
- **Pages Requested:** `8` (`skewTotalPages: 8`; Pages 1–7 = `50` each, Page 8 = `38`)
- **Records Received / Unique / Valid PN:** `388` / `388` / `388` (`assessmentGuidId: c517e71d-f2d6-43ad-b495-9449aa2ed163`)
- **Duplicates / RN Leakage:** `0`
- **Courses Observed (`course?fetchtype=distinct&identifier=NCLEX_PN`):** `4` PN courses (`programGuidId: f003919e-7865-4219-9948-559bc1b82d53`).

---

## 3. Acceptance Status

**BACKEND CATALOGUE RECONCILIATION PASSED (3/3 PN subjects, 388/388 PN exams);** authenticated PN learner UI walkthrough remains **INCOMPLETE** due to absence of authorized PN learner credentials and AUIT webview host hang on `/dashboards/nclex-pn`.
