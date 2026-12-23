# PREPFORD — PHASE N.4.8 FREE ACCESS BACKEND CONTRACT REPORT

**Date:** 2026-12-22  
**Dependency:** `BE-01` (`N452-DEF-11`)  
**Backend:** `https://explicitbackend.com` (`.NET Castoline`, outside accessible repository)

## 1. Frontend Allowance Adapter & Client Tracking (Verified)
- `src/lib/learner/freeAccessEntitlement.ts`:
  - `FREE_ACCESS_QUESTION_LIMIT = 10`
  - `extractBackendFreeAllowance(payload)` inspects `freeAllowance` / `freeAccess` (`freeQuestionsLimit`/`limit`, `freeQuestionsUsed`/`used`, `freeQuestionsRemaining`/`remaining`, `freeAccessExhausted`/`exhausted`, `freeAllowanceScope`/`scope`) and returns `null` when absent.
  - `capFreeAccessQuestions` and `evaluateFreeAccessExamState` enforce the 10-question cap and distinguish `full_access`, `subscription_loading`, `free_access_active`, `free_access_exhausted`, and `empty_exam`.
- `src/components/common/dashboards/modals/useExamAccessGuard.tsx`:
  - Isolates `NCLEX_RN` and `NCLEX_PN` allowances per `learnerKey` via `readClientFreeAllowance(pathway, learnerKey)` and gates unsubscribed learners when exhausted.

## 2. Live Backend Contract Audit
- **Probe (`2026-12-22T13:55:22.956Z`):**
  - `GET /api/castoline/strata/learning/programs/list/distinct?fetchtype=distinct` -> `400` (`1120ms`, `hasFreeAllowance: false`)
  - `GET /api/castoline/strata/assessment/assessments/list/distinct?fetchtype=distinct&page=1&perPage=5` -> `ERROR ETIMEDOUT fetch failed` (`273ms`)
- **Finding:** Backend source access is unavailable in this repository. `.NET Castoline` (`explicitbackend.com`) does not expose `freeAllowance` / `freeAccess` metadata or atomic server-side 10-question consumption/exhaustion enforcement (`403` / `freeAccessExhausted: true`).

## 3. Contract Mismatches & Status
- **Client-only vs. Authoritative Server:** Client-side `readClientFreeAllowance` is not persistent across devices/cleared storage and cannot prevent direct API bypass.
- **Status:** **BLOCKED** (`BE-01` / `N452-DEF-11` remains backend-owned).
