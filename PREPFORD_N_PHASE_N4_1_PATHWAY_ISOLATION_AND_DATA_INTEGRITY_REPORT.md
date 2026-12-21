# PREPFORD-N — PHASE N.4.1 PATHWAY ISOLATION AND DATA INTEGRITY REPORT

**Date:** 2026-12-21  
**Environment:** Local production server (`http://localhost:3000`) + Automated BFF Route Tests

---

## 1. Cross-Pathway & Boundary Test Matrix

| Test Case | Endpoint / Layer | Observed Result | Status |
|---|---|---|---|
| RN subjects (`identifier=NCLEX_RN`) | `/api/nexus/strata/learning/subject` | HTTP 200; `4` RN items (`7efd419d-...`) only | **PASS** |
| PN subjects (`identifier=NCLEX_PN`) | `/api/nexus/strata/learning/subject` | HTTP 200; `3` PN items (`6be437ca-...`) only | **PASS** |
| RN exams (`identifier=NCLEX_RN`) | `/api/nexus/strata/assessment/exam` | HTTP 200; `74` RN items (`1068be22-...`) only | **PASS** |
| PN exams (`identifier=NCLEX_PN`) | `/api/nexus/strata/assessment/exam` | HTTP 200; `388` PN items (`c517e71d-...`) only | **PASS** |
| Unknown pathway (`ATI_TEAS`, `UNKNOWN_TRACK`) | `exam/route.ts`, `subject/route.ts` | HTTP 400 (`Unsupported or unauthorized programme identifier`) | **PASS** |
| Invalid `fetchtype=bogus` | `exam/route.ts` | HTTP 400 (`Invalid Fetchtype`) | **PASS** |
| Unauthenticated `fetchtype=live` / `diy` | `exam/route.ts` | HTTP 401 (`Active learner session credentials are required`) | **PASS** |
| Unauthenticated `assessment/result` | `result/route.ts` | HTTP 401 (`Active learner session credentials are required`) | **PASS** |
| Unauthenticated `exam/upserts` | `upserts/route.ts` | HTTP 401 | **PASS** |
| Missing/cross-pathway GUID in `distinct` response | `exam`, `subject`, `course` BFF routes | Filtered out (fail-closed) in mocked BFF tests | **PASS** |
| Tampered client scoring fields (`isCorrect`, `score`) | `validateUpsertPayloadIntegrity` | Rejected (`valid: false`) | **PASS** |
| Exam Mode answer/rationale protection | `stripAnswerKeysFromExamSession` | Stripped `rationale`, `isCorrect`, `explanation`, `totalScore` | **PASS** |

---

## 2. Cache & Session Isolation

- `fetchBackendPathwayExams` and `LiveBackendProvider` issue `cache: "no-store"` requests with `credentials: "include"`, preventing cross-pathway HTTP cache leakage.
- `result/route.ts` and `exam/route.ts` (`fetchtype=live` / `diy`) verify learner identity via `verifyLearnerSession`, strip client-supplied identity params, and enforce `matchRecordOwner` + `resolveRecordNclexPathway`.
