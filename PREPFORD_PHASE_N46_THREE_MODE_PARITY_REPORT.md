# PREPFORD — PHASE N.4.6 THREE-MODE PARITY REPORT

**Date:** 2026-12-22

## Verification Summary
- **Exam Mode:** `isTimed: true`, `showFeedback: false`, `canShowCorrectAnswer: false`, `canShowHint: false`, `allowSubmit: true`.
- **Review Mode:** `isTimed: false` (countdown disabled in all 16 `UpperStickyNavBar.tsx`), `showFeedback: true`, `showCorrectByDefault: true`, `canShowHint: false`, `isReadOnly: true`; rationales render in `QuestionToolbar.tsx` even when `correctAnswers` is empty.
- **Tutor Mode (and `practice` alias):** `isTimed: false`, `showFeedback: true`, `canShowCorrectAnswer: true`, `showCorrectByDefault: false`, `canShowHint: true`, `allowSubmit: true` across all 17 standalone question renderers.

## Status Classification
- **Implemented:** `src/lib/attempts/exam-mode-utils.{mjs,d.ts}`, `QuestionToolbar.tsx`, 17 standalone question renderers, 16 `UpperStickyNavBar.tsx`.
- **Unit-test verified:** `N452-MODE-01`, `N452-MODE-02`, `N46-MODE-01`, `N46-TIMER-01` all pass.
- **Authenticated verified / Browser verified (live exam):** **Blocked** (authorized learner accounts unavailable in this run).
- **Production verified:** **Not tested**.
