# PREPFORD-N — PHASE N.4.4 FINAL GATE REGISTER

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements`  
**Baseline HEAD:** `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`

---

## 1. Phase N.4.4 Exit Gates

| Gate | Status | Verification Scope |
|---|---|---|
| All existing N.4.3 work preserved | **PASS** | Git diff & all 12 N.4.3 reports intact |
| QuizNurse Free Access parity audited | **PASS** | Documented in `PREPFORD_PHASE_N44_QUIZNURSE_PARITY_AUDIT.md` |
| Free learners browse all backend-returned subjects & exams | **PASS** | Implemented & locally browser verified (62 RN / 388 PN exams visible) |
| Free question allowance applied across all assessment launch paths | **PASS** | Implemented across all 16 RN & PN exam layouts + `BackendAssessmentCatalog` + `useExamAccessGuard`; automated-test verified |
| Subscription precedence & pathway isolation | **PASS** | `subscriptionLoading` guard, `Paid`/`Yes` + validity + userId/userGuidId checks; automated-test verified |
| Exhaustion prompts pathway-correct | **PASS** | Routes to `/dashboards/{nclex-rn\|nclex-pn}/vista/subscriptions/items`; automated-test verified |
| RN & PN catalogue filtering & pagination reconciliation | **PASS** | `exam/route.ts` (`distinct`, `absolute`, `nominal`), `subject/route.ts`, and hooks; automated-test verified |
| N42-DEF-01 through N42-DEF-05 regression-tested | **PASS (Frontend)** | `N42-DEF-02` backend DB source tagging remains backend-owner dependency |
| Automated tests (`npm test`) | **PASS** | `237/237` passing |
| TypeScript (`npx tsc --noEmit`) | **PASS** | `0` errors |
| ESLint (`npm run lint`) | **PASS** | `0` warnings / `0` errors |
| Production build (`npm run build`) | **PASS** | `488/488` static pages built |
| Local browser checks (`http://localhost:3000`) | **PASS** | 12 routes HTTP 200, 4 viewports zero overflow |

## 2. Independent Acceptance Gates

| Gate | Status | Notes |
|---|---|---|
| **RN Free Access (Authenticated Live)** | **BLOCKED** | Requires authorized RN free test account + backend `freeAllowance` persistence |
| **PN Free Access (Authenticated Live)** | **BLOCKED** | Requires authorized PN free test account + backend `freeAllowance` persistence |
| **RN Subscribed Assessment Lifecycle** | **BLOCKED** | Requires authorized RN subscribed test account |
| **PN Subscribed Assessment Lifecycle** | **BLOCKED** | Requires authorized PN subscribed test account |
| **Exam Mode / Review Mode / Tutor Mode (Live)** | **BLOCKED** | Frontend gating & answer-key stripping verified; live authenticated E2E requires test accounts |
| **F-02 PN Lifecycle Verification** | **BLOCKED (OPEN)** | Explicitly kept open; requires independent PN learner account lifecycle acceptance |
