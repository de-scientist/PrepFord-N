# PREPFORD-N — PHASE N.4.3 BACKEND FREE ACCESS CONTRACT AUDIT

**Scope:** Workstream B — PrepFord `.NET Castoline` Backend Contract Audit for Free Access & Entitlements  
**Date:** 2026-12-22  
**Environment:** Local Repository (`C:\Users\gitau\Documents\PrepFord-N`)  
**Branch / Base Commit:** `feature/phase-n43-free-access-entitlements` (from `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)  
**Final Status:** **COMPLETE (Missing Backend 10-Question Allowance Contract Documented)**

---

## 1. Capability Classification

| Capability | Backend Endpoint / BFF Route | Classification | Evidence & Notes |
|---|---|---|---|
| User identity & session | `/api/castoline/system/user/list/current` (`/api/auth/session`, `/api/users/user`) | **Fully supported** | Returns authenticated learner ID, GUID, email, role, pathway |
| Subscription entitlements | `/api/castoline/nexus/subscription/packages/list/distinct` (`/api/nexus/dominion/subscription/package`) | **Fully supported** | Returns `userSubscriptions` with `subscriptionStatus`, `subscriptionHasPaid`, `validFrom`, `validUntil` |
| Subject catalogue (RN/PN) | `/api/castoline/strata/learning/subjects/list/{distinct,absolute}` (`/api/nexus/strata/learning/subject`) | **Fully supported** | Available to unsubscribed learners; BFF `absolute` now enforces `?pathway=` + `skewTotal` reconciliation |
| Exam catalogue (RN/PN) | `/api/castoline/strata/assessment/exams/list/{distinct,absolute}` (`/api/nexus/strata/assessment/exam`) | **Fully supported** | Available to unsubscribed learners; BFF `absolute` & `distinct` enforce RN/PN isolation |
| Live exam session & questions | `/api/castoline/strata/assessment/exams/list/live` (`/api/nexus/strata/assessment/exam?fetchtype=live`) | **Partially supported** | Returns `exam`, `sections`, `questions`, `examActions`, `resumeAnswers`. Missing `freeAllowance` / `remaining` fields; returns 0 questions for some exams on Free Access (`N42-DEF-03`) |
| Free 10-question allowance tracking | None on Castoline backend | **Missing** | No endpoint or DTO field tracks learner-scoped 10-question usage/remaining count or enforces cross-exam/cross-mode 10-question exhaustion server-side |
| Answer submission & persistence | `/api/castoline/strata/assessment/exams/upsert/user/answers` (`/api/nexus/strata/assessment/exam/upserts`) | **Partially supported** | Persists answers and enforces payload integrity (`validateUpsertPayloadIntegrity`), but backend does not reject >10 free questions with a dedicated `FREE_ALLOWANCE_EXHAUSTED` contract |
| Results & reports | `/api/castoline/strata/assessment/exams/results/list/*` (`/api/nexus/strata/assessment/result`) | **Fully supported** | Ownership & pathway filtered; BFF now reconciles `totalPages` when filtered |
| Review & Tutor modes | `/api/castoline/strata/assessment/exams/list/live` | **Fully supported** | `stripAnswerKeysFromExamSession` enforces `requireServerTutorClaim: true` / submitted attempt |
| CAT | Pending on Castoline backend | **Missing** | `LearnerDashboardView.tsx` discloses IRT CAT endpoint is pending; `CatWorkspace` uses `BackendAssessmentCatalog` |
| RAT / StandAlone | Uses `BackendAssessmentCatalog` -> `exams/list/distinct` | **Partially supported** | Catalogue & standard runner work; no separate RAT/StandAlone engine |

## 2. Required Backend Contract (Requested from Castoline Backend Owner)

To achieve 100% server-authoritative 10-question Free Access enforcement across refreshes, tabs, exams, and modes:
1. **`freeAllowance` object** on `GET /api/castoline/system/user/list/current` and `GET /api/castoline/strata/assessment/exams/list/live`:
   - `{ limit: 10, used: number, remaining: number, exhausted: boolean, scope: "pathway" | "learner" }`
2. **Server-side question provisioning** on `exams/list/live` for eligible unsubscribed learners (up to `remaining` questions, max 10, rather than returning 0 sections/questions).
3. **Server-side enforcement** on `exams/upsert/user/answers`: return HTTP `402` or `403` with `{ freeAccessExhausted: true, message: "..." }` once 10 free questions have been consumed.
