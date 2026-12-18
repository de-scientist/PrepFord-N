# PREPFORD-N — PHASE N.2 ASSESSMENT INTEGRITY AUDIT

**Date:** 2026-12-18  
**Status:** **AUTOMATED-VERIFIED — LIVE AUTHENTICATED LIFECYCLE BLOCKED (F-02 OPEN)**

---

## 1. Integrity Controls Audited

| Control | Implementation & Code Evidence | Automated-Tested | Live Browser-Tested |
|---|---|---|---|
| Server-side question delivery & no simulated fallback | `LiveBackendProvider.listQuestions()` throws `LiveProviderUnavailableError`; `CatWorkspace`, `RatWorkspace`, `StandAloneWorkspace`, and `PerformanceIntelligenceWorkspace` (fixed N2-02) gate `listQuestions()` behind `svc.isSimulated`. | Yes (`phase-n-verification.test.ts`, `phase-n2-verification.test.ts`) | **BLOCKED** (needs auth) |
| Exam Mode answer secrecy | Answer keys stripped in Assessment Mode; AI Tutor locks answer keys via `isAssessmentLocked` (`PrepFordAiDrawer.tsx` & `buildGroundedLearningContext`). | Yes (`AI-03`, `phase-n-verification.test.ts`) | **BLOCKED** |
| Persisted answer count & error visibility | `answeredCount` counts only persisted (`!dirty && !error`) answers; error toasts remain visible `5000ms`. | Yes (`phase-n-verification.test.ts`) | **BLOCKED** |
| RN/PN assessment isolation | Pathway allowlists (`NCLEX_RN` vs `NCLEX_PN`), BFF scope enforcement, and AI `navigate_resource` fail-closed isolation (`N2-01`). | Yes (`phase-a`/`b`, `N2-01`) | **BLOCKED** |
| Backend-authoritative timer, scoring, & attempt limits | Enforced by backend BFF assessment endpoints (`exams/assessment/*`). | Yes (mocked BFF tests) | **BLOCKED** (no subscribed PN/RN test attempts) |

---

## 2. Outstanding Limitations

- Live authenticated assessment execution (question delivery, answer persistence, timer restoration on reload, finalization, backend scoring, and attempt-history update) could not be executed in the browser because no authorized RN or PN learner credentials/attempts were supplied.
