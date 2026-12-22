# PREPFORD — PHASE N.4.7 THREE-MODE REGRESSION REPORT

**Date:** 2026-12-22

## Verification Summary
- **Exam Mode:** `isTimed: true`, `showFeedback: false`, `canShowCorrectAnswer: false`, `canShowHint: false`, `allowSubmit: true`. Answer persistence, submission, scoring, and timer persistence preserved.
- **Review Mode:** `isTimed: false` (countdown disabled in all 16 `UpperStickyNavBar.tsx` layouts), `showFeedback: true`, `showCorrectByDefault: true`, `canShowHint: false`, `isReadOnly: true`; rationales and explanations render even when `correctAnswers` is empty.
- **Tutor Mode (and `practice` alias):** `isTimed: false`, `showFeedback: true`, `canShowCorrectAnswer: true`, `showCorrectByDefault: false`, `canShowHint: true`, `allowSubmit: true` across all 17 standalone question renderers.

## Status Classification
- **Implemented:** Preserved intact from N.4.5.2/N.4.6 without mode collapse.
- **Unit-test verified:** All three-mode parity and timer tests pass in `npm test` (`260/260`).
- **Authenticated verified / Browser verified (live exam):** **Blocked** (authorized learner accounts unavailable).
- **Production verified:** Not tested.
