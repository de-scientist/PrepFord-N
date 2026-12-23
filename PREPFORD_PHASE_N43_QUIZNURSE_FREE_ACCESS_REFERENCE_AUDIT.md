# PREPFORD-N — PHASE N.4.3 QUIZNURSE FREE ACCESS REFERENCE AUDIT

**Scope:** Workstream A — QuizNurse 10-Free-Question Product Model Reference Audit  
**Date:** 2026-12-22  
**Environment:** Local Repository (`C:\Users\gitau\Documents\PrepFord-N`)  
**Branch / Base Commit:** `feature/phase-n43-free-access-entitlements` (from `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)  
**Final Status:** **COMPLETE (Product Reference Documented; QuizNurse Source External to Repo)**

---

## 1. Inspection Scope & Source Availability

- The standalone QuizNurse application source code is **not** located inside `C:\Users\gitau\Documents\PrepFord-N`.
- Within `PrepFord-N`, QuizNurse product patterns are referenced directly in:
  - `src/components/account/AccountIdentityMenu.tsx` (`QUIZNURSE_ACCOUNT_THEME`)
  - `src/components/search/seekBrandConfig.ts` (`QUIZNURSE_SEEK_THEME`)
  - `src/components/pwa/pwa-install-scheduler.ts` ("Matches established QuizNurse installation cadence and dismissal semantics")
  - `src/lib/community/service.ts` (`SHARED_FREE_INTERACTION_LIMIT = 10`)
  - `src/app/web/(livexams)/nclex-rn/vista/exam/(layout)/generic/page.tsx` (`AccessLimitCard`: `"You've Reached The End Of The {total} Free Questions"`)

## 2. Established QuizNurse Free Access Behavioral Rules

| Dimension | QuizNurse Reference Behavior | PrepFord-N Alignment |
|---|---|---|
| Catalogue discovery | Unsubscribed learners browse all subjects and exams | Preserved: no subscription filter on subject/exam catalogues |
| Free question pass | 10-free-question pass for eligible unsubscribed learners | `FREE_ACCESS_QUESTION_LIMIT = 10` in `src/lib/learner/freeAccessEntitlement.ts` |
| Authority | Backend entitlements and usage determine access | Frontend never fabricates entitlements; awaits backend `freeAllowance` contract |
| Exhaustion | Clear upgrade prompt with route to subscription plans | `FreeAccessExhaustedCard` + `AccessLimitCard` + `SubscriptionAlertModal` |
| Context preservation | Return to intended exam/mode after auth/verification | Preserved via `redirectPath` in `LoginModal` / auth flow |
| Direct-route & refresh safety | Allowance cannot be reset via refresh, mode switch, or URL | Frontend caps at `<= 10`; full cross-exam/cross-refresh enforcement requires `.NET Castoline` backend contract |

## 3. Gaps Requiring Backend Support

- QuizNurse internal API payloads were **not** copied into PrepFord-N.
- PrepFord's `.NET Castoline` backend does not yet expose a learner-scoped or pathway-scoped `freeAllowance` endpoint or DTO field (documented in `PREPFORD_PHASE_N43_BACKEND_FREE_ACCESS_CONTRACT_AUDIT.md`).
