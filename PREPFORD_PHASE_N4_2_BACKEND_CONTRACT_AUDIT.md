# PREPFORD-N — PHASE N.4.2 BACKEND CONTRACT AUDIT

**Date:** 2026-12-21  
**Environment:** Repository (`C:\Users\gitau\Documents\PrepFord-N`) at `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`  
**Final Gate Status:** **COMPLETE (Contract Documented)**

---

## 1. Authoritative Pathway & Program Identifiers (`src/lib/config/nclexProgramIdentity.ts`)

| Identifier | NCLEX-RN | NCLEX-PN |
|---|---|---|
| Program ID | `8` | `7` |
| Program GUID | `712cb755-999e-4e87-a6a9-b1cdcf67cda2` | `f003919e-7865-4219-9948-559bc1b82d53` |
| Assessment ID | `7` | `6` |
| Assessment GUID | `1068be22-8f41-444e-b794-d504752a1018` | `c517e71d-f2d6-43ad-b495-9449aa2ed163` |
| Primary Course ID | `30` | `40` |
| Primary Course GUID | `7efd419d-8d87-4bd3-b765-08b8acbaa65c` | `6be437ca-8cc9-4908-bb67-bbe3392a793d` |

## 2. BFF-to-Backend Route Mapping

- **Session:** `GET /api/auth/session` & `GET /api/users/user?fetchtype=current` -> `/api/castoline/system/user/list/current` (requires `x-casto-line` and `x-casto-badge` headers; fails closed on 3xx/401/403).
- **Exams Catalogue & Live Session:** `GET /api/nexus/strata/assessment/exam`
  - `fetchtype=distinct` -> `/api/castoline/strata/assessment/exams/list/distinct`
  - `fetchtype=absolute` -> `/api/castoline/strata/assessment/exams/list/absolute`
  - `fetchtype=live` -> `/api/castoline/strata/assessment/exams/list/live` (auth required; enforces `matchRecordOwner` & pathway match; calls `stripAnswerKeysFromExamSession` with `requireServerTutorClaim: true`).
  - `fetchtype=diy` -> `/api/castoline/strata/assessment/exams/list/diy/live` (auth required; ownership & answer-key stripping enforced).
- **DIY Exam Creation:** `POST /api/nexus/strata/assessment/exam/diy` -> `/api/castoline/strata/assessment/exams/diy/learning/store` (auth required; pathway & mode allowlist `practice`, `tutor`, `review`, `exam`, `test`; question count `1..300`).
- **Answers, Tools & Lifecycle Upserts:** `POST /api/nexus/strata/assessment/exam/upserts`
  - `ExamAnswers` -> `/api/castoline/strata/assessment/exams/upsert/user/answers`
  - `ExamActions` -> `/api/castoline/strata/assessment/exams/upsert/actions`
  - `QuestionActions` -> `/api/castoline/strata/assessment/exams/upsert/question/actions`
  - `ExamLifecycle` (`ActionExamDuration`, `ActionExamPause`, `ActionExamResume`, `ActionExamTerminate`, `ActionExamSubmit`) -> `/api/castoline/strata/assessment/exams/upsert/lifecycle`
  - `ExamPreferences` -> `/api/castoline/strata/assessment/exams/upsert/preferences`
  - Enforces `validateUpsertPayloadIntegrity` (blocks client-supplied `isCorrect`, `score`, `scoreWeight`, `totalScore`, `percentage`, `passed`, `userId`, etc.).
- **Results & History:** `GET /api/nexus/strata/assessment/result` -> `/api/castoline/strata/assessment/exams/results/list/*` (enforces learner ownership and pathway filtering).

## 3. Assessment Mode Support & Limitations

- **Exam / Practice / Tutor / Review:** Supported via `/api/castoline/strata/assessment/exams/list/live` and `upsert/*`. `Review` and `Tutor` answer keys are only returned/preserved when server-authorized (`isServerAuthorizedTutorSession` or `hasSubmittedExamAttempt`).
- **CAT:** **Backend Pending.** `LearnerDashboardView.tsx` explicitly discloses that IRT item selection & logit passing standard requires the hosted Castoline .NET CAT endpoint, which is not yet enabled. `CatWorkspace` falls back to `BackendAssessmentCatalog` (`fetchBackendPathwayExams`).
- **RAT / StandAlone:** In production (`LiveBackendProvider`), `RatWorkspace` and `StandAloneWorkspace` do not use separate backend engines; they render `BackendAssessmentCatalog` (`fetchBackendPathwayExams`) and link to the standard exam runner (`/web/nclex-{rn|pn}/vista/exam/generic`).
