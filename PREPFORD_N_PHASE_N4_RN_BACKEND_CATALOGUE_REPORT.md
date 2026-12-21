# PREPFORD-N — PHASE N.4 RN BACKEND CATALOGUE REPORT

**Date:** 2026-12-21  
**Pathway:** `NCLEX_RN` (Program ID `8`, Program GUID `712cb755-999e-4e87-a6a9-b1cdcf67cda2`, Primary Course GUID `7efd419d-8d87-4bd3-b765-08b8acbaa65c`, Assessment GUID `1068be22-8f41-444e-b794-d504752a1018`)  
**Status:** **IMPLEMENTED & MOCKED-TEST VERIFIED — LIVE BACKEND CATALOGUE VERIFICATION INCOMPLETE**

---

## 1. Architecture & Verified Endpoints

- **Subjects:**
  - `LiveBackendProvider.listSubjects("NCLEX_RN")` (`src/lib/frontend-data/liveBackendProvider.ts`) now queries `/api/nexus/strata/learning/subject?fetchtype=distinct&identifier=NCLEX_RN&page=<n>&perPage=100` (paginating up to `totalPages`, deduplicated by `guidId`/`id`).
  - BFF route `src/app/api/nexus/strata/learning/subject/route.ts` resolves `"NCLEX_RN"` to course GUID `7efd419d-8d87-4bd3-b765-08b8acbaa65c` via `resolveNclexCourseGuid` and filters `d.items` to matching `courseGuidId`.
- **Exams:**
  - `fetchBackendPathwayExams("NCLEX_RN")` (`src/lib/learner/backendAssessments.ts`) now queries `/api/nexus/strata/assessment/exam?fetchtype=distinct&identifier=NCLEX_RN&page=<n>&perPage=100` (paginating up to `totalPages`, deduplicated by `guidId`).
  - BFF route `src/app/api/nexus/strata/assessment/exam/route.ts` resolves `"NCLEX_RN"` to assessment GUID `1068be22-8f41-444e-b794-d504752a1018` via `resolveNclexAssessmentGuid` and filters `d.items` to matching `assessmentGuidId`.
  - Defense-in-depth: `fetchtype=absolute` in `exam/route.ts` also filters by `pathway` when provided, and `fetchtype=relative` in `subject/route.ts` validates `parentName`.

## 2. Fail-Closed & No-Fallback Guarantees

- `401` / `403` and `>= 500` responses never fall back to `DevFixtureProvider` or hardcoded catalogues.
- Live authenticated backend catalogue counts and pagination completeness against `http://108.61.9.189:8008` / `https://www.prepford.com` require an authorized RN learner session and were not executed in this session.
