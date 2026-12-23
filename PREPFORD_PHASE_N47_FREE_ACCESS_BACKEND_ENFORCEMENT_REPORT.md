# PREPFORD — PHASE N.4.7 FREE ACCESS BACKEND ENFORCEMENT REPORT

**Date:** 2026-12-22  
**Dependency:** `BE-01` (`N452-DEF-11`)  
**Backend:** `https://explicitbackend.com` (`.NET Castoline`)

## Current Architecture & Findings
- **Frontend Adapter Ready:** `src/lib/learner/freeAccessEntitlement.ts` (`extractBackendFreeAllowance`, `capFreeAccessQuestions`, `evaluateFreeAccessState`) already supports backend-authoritative fields (`freeAllowance` / `freeAccess`: `freeQuestionsLimit`, `freeQuestionsUsed`, `freeQuestionsRemaining`, `freeAccessExhausted`, `freeAllowanceScope`).
- **Client Tracking:** `useExamAccessGuard.tsx` and `freeAccessEntitlement.ts` isolate `NCLEX_RN` and `NCLEX_PN` allowances per learner key (`readClientFreeAllowance`), preserve allowance across pagination/reload, and handle final-question submission (`45caa82`).
- **Backend Gap:** `.NET Castoline` (`explicitbackend.com`) does **not** currently expose `freeAllowance` fields or enforce a server-side atomic 10-question cap per learner and pathway. No speculative backend endpoints or DTO fields were invented.

## Required Backend Contract (for Backend Owner)
1. Return learner-scoped, pathway-scoped (`NCLEX_RN` / `NCLEX_PN`) `freeAllowance` metadata (`limit: 10`, `used`, `remaining`, `exhausted`, `scope`) on session/exam/question responses.
2. Perform atomic, idempotent server-side consumption on unique question submission (pagination, reload, and duplicate submissions must not double-consume).
3. Return authoritative exhausted response (`403` / `freeAccessExhausted: true`) when `remaining === 0`, and reconcile cleanly upon active subscription activation.

## Status Classification
- **Implemented:** Frontend adapter and learner/pathway-scoped UI enforcement (`freeAccessEntitlement.ts`, `useExamAccessGuard.tsx`).
- **Unit-test verified:** Prior N.4.6 Free Access tests + full suite pass.
- **Backend verified:** **Blocked** — server-side enforcement absent on `.NET Castoline`.
- **Authenticated verified:** **Blocked**.
- **Production verified:** Not tested.
