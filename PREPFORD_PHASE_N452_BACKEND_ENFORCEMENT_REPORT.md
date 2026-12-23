# PREPFORD — PHASE N.4.5.2 BACKEND ENFORCEMENT REPORT

- **Scope:** Stage F2 — Audit of server-side vs frontend enforcement for Free Access allowance, session ownership, and exam integrity.
- **Environment:** Local production build (`http://localhost:3097`) + code audit of `src/app/api/nexus/strata/assessment/exam/route.ts`, `src/app/api/nexus/strata/assessment/exam/upserts/route.ts`, `src/lib/learner/freeAccessEntitlement.ts`, `src/components/assessments/usePathwayFreeAccessExam.ts`.
- **Test Account Category:** RN Free, PN Free.

## Exact Procedure
1. Audited `usePathwayFreeAccessExam.ts`, `freeAccessEntitlement.ts`, `exam/route.ts`, and `exam/upserts/route.ts`.
2. Observed live Free Access consumption, reload persistence, and `/upserts` behaviour in RN Free and PN Free browser sessions.

## Expected Result
- Backend (`https://explicitbackend.com`) enforces the 10-question Free Access cap server-side and rejects saves beyond the allowance.

## Actual Result
- **Free Access 10-question cap is currently enforced on the frontend only (`localStorage` + `capFreeAccessQuestions`), NOT by `explicitbackend.com`.**
  - `extractBackendFreeAllowance` returned `null` because `explicitbackend.com` did not supply `freeAllowance` fields in `/api/users/user?fetchtype=current` or `/api/nexus/strata/assessment/exam?fetchtype=live`.
  - `usePathwayFreeAccessExam` fell back to `clientAllowance` (`prepford_free_access_v1` in `localStorage`), meaning a learner clearing `localStorage` or opening a fresh browser session could reset the client-side counter.
  - `exam/route.ts` (`fetchtype=live`) enforces learner session verification (`verifyLearnerSession`), learner ownership (`matchRecordOwner`), cross-pathway blocking (`resolveRecordNclexPathway`), and answer-key stripping (`stripAnswerKeysFromExamSession`) at the Next.js BFF layer.

## Evidence
- `src/components/assessments/usePathwayFreeAccessExam.ts` lines 71–108 (`if (... backendAllowance) return;`).
- `src/app/api/nexus/strata/assessment/exam/route.ts` lines 113–168 and 418–466.
- Live RN Free & PN Free sessions: `POST /api/nexus/strata/assessment/exam/upserts` accepted saves without returning any backend allowance counter.

## Status
**PARTIALLY BLOCKED / GAP CONFIRMED** (BFF session/ownership/answer-key protection verified; backend Free Access allowance enforcement unavailable).

## Defect References
- `N452-DEF-11`: Backend `https://explicitbackend.com` does not enforce or return Free Access 10-question allowance state.

## Remediation
Frontend preserves `reconcileFreeAllowance(backendAllowance, clientAllowance)` so backend enforcement takes precedence automatically once implemented server-side.

## Outstanding Dependencies
`.NET Castoline` backend owner must implement persistent server-side `freeAllowance` tracking and enforcement on `/api/castoline/strata/assessment/exams/upsert/*` and `/list/live`.
