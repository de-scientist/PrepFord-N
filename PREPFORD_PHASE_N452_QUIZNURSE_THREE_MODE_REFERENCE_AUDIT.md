# PREPFORD — PHASE N.4.5.2 QUIZNURSE THREE-MODE REFERENCE AUDIT

**Date:** 2026-12-22  
**Reference Repository:** `C:\Users\gitau\Documents\Nurvia-Prep` (inspected read-only)  
**Target Repository:** `C:\Users\gitau\Documents\PrepFord-N`

---

## 1. QuizNurse Source of Truth Inspected

Read-only inspection of `C:\Users\gitau\Documents\Nurvia-Prep` confirmed the canonical three-mode architecture in:
- `src/lib/attempts/exam-mode-utils.mjs` (`normalizeExamModeParam`, `resolveInitialDeliveryMode`)
- `src/lib/attempts/exam-experience-state.ts` (`ExamExperienceStage`, `getStageAvailability`, `resolveQuestionReviewStatus`)
- `src/lib/attempts/tutor-service.ts` (contextual tutor actions & grounded clinical study coach)
- `src/app/web/(livexams)/partials/components/QuestionToolbar.tsx` (mode-gated hint, correct answer, rationale, and flag controls)

## 2. Three-Mode Behavioural Specification

| Dimension | Exam Mode (`Exam` / `Test`) | Review Mode (`Review`) | Tutor Mode (`Tutor` / `Practice`) |
|---|---|---|---|
| **Entry conditions** | Active or new assessment launch (`?mode=Exam`) | Post-assessment or review launch (`?mode=Review`) | Guided learning launch (`?mode=Tutor` or `?mode=Practice`) |
| **Question presentation** | Full question stem & options, zero answer-key leakage | Question stem, options, learner selection, and authoritative answer/rationale | Question stem, options, optional hint, and contextual feedback |
| **Answer selection** | Interactive; learner selects/changes answers | Read-only review; completed attempt answers preserved | Interactive; learner selects answers and checks feedback |
| **Answer persistence** | Persists via `/api/nexus/strata/assessment/exam/upserts` | Read-only; never mutates submitted attempt score | Persists where supported by attempt session |
| **Timer behaviour** | Countdown timer active; persists across reload; auto-submits on expiry | Timer disabled (post-assessment review never auto-submits) | Untimed / non-strict guidance |
| **Answer visibility** | **Hidden** (`showFeedback = false`, `canShowCorrectAnswer = false`) | **Visible by default** (`showFeedback = true`, `showCorrect = true`) | **Available immediately** (`showFeedback = true`, `canShowCorrectAnswer = true`) |
| **Rationale & hint visibility** | **Hidden** in Exam Mode | **Rationale visible** (even if `correctAnswers` array is empty); hint hidden | **Hint & Rationale visible** (`canShowHint = true`, `canShowCorrectAnswer = true`) |
| **Submission** | Submit button enabled when exam is not truncated by access cap | No active exam submission | Submit/finish supported |
| **RN/PN & Free Access** | Strictly scoped to learner pathway and 10-question free allowance | Scoped to learner pathway | Scoped to learner pathway and 10-question free allowance |
