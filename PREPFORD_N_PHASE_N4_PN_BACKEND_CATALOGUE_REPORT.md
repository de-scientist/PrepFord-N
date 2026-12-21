# PREPFORD-N — PHASE N.4 PN BACKEND CATALOGUE REPORT

**Date:** 2026-12-21  
**Pathway:** `NCLEX_PN` (Program ID `7`, Program GUID `f003919e-7865-4219-9948-559bc1b82d53`, Primary Course GUID `6be437ca-8cc9-4908-bb67-bbe3392a793d`, Assessment GUID `c517e71d-f2d6-43ad-b495-9449aa2ed163`)  
**Status:** **IMPLEMENTED & MOCKED-TEST VERIFIED — LIVE BACKEND CATALOGUE VERIFICATION INCOMPLETE**

---

## 1. Cross-Pathway Leakage Defect Remediated

- **Previous defect:** `fetchBackendPathwayExams("NCLEX_PN")` previously called `/api/nexus/strata/assessment/exam?fetchtype=absolute&pathway=NCLEX_PN`. Because `fetchtype=absolute` in `exam/route.ts` filtered against `ALLOWED_ASSESSMENT_GUIDS` (which includes both RN and PN) without checking the `pathway` query parameter, PN learners could receive RN exams.
- **Remediation:**
  1. `fetchBackendPathwayExams("NCLEX_PN")` now calls `fetchtype=distinct&identifier=NCLEX_PN&page=<n>&perPage=100` with pagination and deduplication.
  2. `exam/route.ts` `fetchtype=absolute` now also enforces `pathway` filtering when `pathway` is supplied.
  3. `LiveBackendProvider.listSubjects("NCLEX_PN")` and `listCourses("NCLEX_PN")` now call `fetchtype=distinct&identifier=NCLEX_PN` with pagination.
  4. `nclex-pn/.../generic/partials/StickyFooter.tsx` fixed `"nalex-pn"` -> `"nclex-pn"`.

## 2. Live Backend Limitation

- Live authenticated PN subject/exam counts and **F-02** end-to-end PN assessment lifecycle remain unverified against the live backend without an authorized PN learner session.
