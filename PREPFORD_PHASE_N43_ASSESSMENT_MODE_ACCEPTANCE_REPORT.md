# PREPFORD-N — PHASE N.4.3 ASSESSMENT MODE ACCEPTANCE REPORT

**Scope:** Workstream E — Exam, Review, Tutor, CAT, RAT, and StandAlone Mode Integration  
**Date:** 2026-12-22  
**Environment:** Local Repository (`C:\Users\gitau\Documents\PrepFord-N`)  
**Branch / Base Commit:** `feature/phase-n43-free-access-entitlements` (from `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)

---

## 1. Mode Verification Summary

| Mode | Entitlement & Integrity Behavior | Status |
|---|---|---|
| **Exam Mode** | Subscribed learners get full access & backend timer; unsubscribed learners are capped at `FREE_ACCESS_QUESTION_LIMIT = 10` (`FreeAccessBanner` / `FreeAccessExhaustedCard`); answer keys stripped by `stripAnswerKeysFromExamSession` | **PARTIAL** (Local code/tests pass; live subscribed/free browser run blocked on auth credentials) |
| **Review Mode** | Answer keys & rationales require server-authorized submitted attempt; does not bypass 10-question limit | **BLOCKED** (Requires live subscribed/submitted attempt) |
| **Tutor Mode** | `requireServerTutorClaim: true` enforced in `exam/route.ts`; subject to 10-question cap for unsubscribed learners | **BLOCKED** (Requires live authorized account) |
| **CAT** | `useExamAccessGuard` enforces pathway-scoped active subscription (`N42-DEF-04`); IRT CAT engine remains pending on Castoline backend | **BLOCKED** (Backend IRT endpoint pending) |
| **RAT / StandAlone** | `BackendAssessmentCatalog` (`fetchBackendPathwayExams`) enforces RN/PN pathway isolation (`N42-DEF-02`) and links to `generic` exam runner | **PARTIAL** (Code/tests pass; live browser run requires auth) |
