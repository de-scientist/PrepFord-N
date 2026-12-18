# PREPFORD-N — PHASE M EXAMINATION RESOURCE BACKEND AUDIT

**Date:** 2026-12-18  
**Scope:** Backend-first examination resource delivery across `NCLEX_RN` and `NCLEX_PN`  

---

## 1. Mandatory Retrieval & Fallback Policy

1. Establish authenticated learner identity (`x-casto-line` + `x-casto-badge` verified via `verifyLearnerSession`).
2. Establish pathway context (`NCLEX_RN` or `NCLEX_PN`).
3. Establish subscription entitlement (`useExamAccessGuard` + `resolveSubscriptionAccess`).
4. Request examination resources from the backend BFF contract (`/api/nexus/strata/assessment/exam`, `/api/nexus/strata/assessment/assessment`, `/api/nexus/strata/assessment/result`).
5. Backend errors (`5xx`, `401`, `403`, timeouts, malformed responses) **never** activate frontend fallbacks — they render an honest `ErrorState` with Retry.
6. Client-side `DEV_QUESTIONS` (`LiveBackendProvider.listQuestions`) remains strictly disabled (`LiveProviderUnavailableError`) in production and live browser sessions so simulated questions can never replace backend-authoritative exams.

---

## 2. Resource Category Matrix

| Resource Category | Backend Contract | Retrieval Implementation | Fallback Eligibility | Authorization & Integrity | Verification |
|---|---|---|---|---|---|
| Practice / Strata Exams (`exams/distinct/overview`, `exams/absolute/{overview,outline}`) | `GET /api/nexus/strata/assessment/exam` | `useNominalStrataExams`, `useAbsoluteStrataExams` | None (backend-only) | `useExamAccessGuard` + `resolveSubscriptionAccess`; fixed `exams/absolute` 404 route to `/web/nclex-{rn,pn}/vista/exam/generic` | Fixed & Automated-Tested |
| CAT Assessments (`/vista/assessment/cat`) | `GET /api/nexus/strata/assessment/exam?fetchtype=absolute&pathway=...`, `GET /api/nexus/strata/assessment/result` | `CatWorkspace` → `fetchBackendPathwayExams` + `BackendAssessmentCatalog` | None in live sessions; `DevFixtureProvider` isolated to unit tests | `useExamAccessGuard` + pathway isolation; `ErrorState` on 401/403/5xx | Implemented & Automated-Tested |
| RAT Assessments (`/vista/assessment/rat`) | `GET /api/nexus/strata/assessment/exam?fetchtype=absolute&pathway=...`, `GET /api/nexus/strata/assessment/result` | `RatWorkspace` → `fetchBackendPathwayExams` + `BackendAssessmentCatalog` | None in live sessions | `useExamAccessGuard` + pathway isolation | Implemented & Automated-Tested |
| StandAlone Practice (`/vista/assessment/standalone`) | `GET /api/nexus/strata/assessment/exam?fetchtype=absolute&pathway=...`, `subject`, `result` | `StandAloneWorkspace` → `fetchBackendPathwayExams` + `BackendAssessmentCatalog` | None in live sessions | `useExamAccessGuard` + pathway isolation | Implemented & Automated-Tested |
| Live Exam Delivery (`/web/nclex-{rn,pn}/vista/exam/generic`) | `GET /api/nexus/strata/assessment/exam?fetchtype=live`, `POST /api/nexus/strata/assessment/exam/upserts` | `LiveStrataExamContext` + `useLiveExamActionContext` | None | `verifyLearnerSession`, `stripAnswerKeysFromExamSession`, server-side `validateUpsertPayloadIntegrity`; `answeredCount` only counts persisted (`!dirty && !error`) answers | Fixed & Automated-Tested |
| Study Library Documents (`/vista/study/hub`) | `GET /api/nexus/strata/content/document?fetchtype=absolute&pathway=...` | `LiveBackendProvider.listStudyResources` | Genuine empty state when 0 backend documents | `verifyLearnerSession` + pathway filtering + `/api/media/` URL sanitization | Implemented & Automated-Tested |
