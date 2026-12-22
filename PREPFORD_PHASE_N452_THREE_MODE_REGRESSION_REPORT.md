# PREPFORD — PHASE N.4.5.2 THREE-MODE REGRESSION REPORT

**Date:** 2026-12-22  
**Test File:** `tests/phase-n4-5-2-parity-and-cleanup.test.ts`

---

## 1. Automated Mode Regression Coverage

- `N452-MODE-01`: Verifies `normalizeExamModeParam` and `getExamModeCapabilities` across `Exam`, `Review`, `Tutor`, `Practice`, and `Preview`.
- `N452-MODE-02`: Verifies `QuestionToolbar.tsx` hides hints/answers in `Exam` mode, defaults `showCorrect` to `true` in `Review` mode, renders rationales even when `correctAnswers` is empty, and verifies `standalone/*.tsx` enables `showFeedback` for `review`, `tutor`, and `practice`.
- `N452-FREE-01`: Verifies all 16 RN/PN exam layout `UpperStickyNavBar.tsx` files disable the countdown timer in `Review` mode and persist remaining seconds in `sessionStorage` across reload, and verifies all 16 `page.tsx` files allow `Submit` on non-truncated exams.

## 2. Result

All mode parity assertions pass inside the `249/249` `npm test` run.
