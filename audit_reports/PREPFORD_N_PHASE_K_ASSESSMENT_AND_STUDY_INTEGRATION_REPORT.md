# PREPFORD-N — PHASE K: ASSESSMENT & STUDY INTEGRATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Implementation Date (UTC):** `2026-12-02`
- **Scope:** Phase K-07 (Examination Experience & SATA), Phase K-08 (Flashcards & SM-2), Phase K-09 (Study Hub & Learning Resources).

---

## 1. Examination Experience & DIY Builder (Phase K-07)

- **Default Question Count & Exact Validation:**
  - Added `DEFAULT_EXAM_QUESTION_COUNT = 50` and `validateExactQuestionCount()` in `src/lib/utils/exams/examContract.ts`.
  - Updated `src/app/dashboards/shared/modal/diyExamCreation.tsx` so custom exam creation defaults to **50 questions** (preserving the `Draw all` toggle), validates exact integer bounds (`1 <= count <= availableQuestions`), displays an accessible `role="alert"` error when invalid, and disables submission (`canSubmit`) until exact validation passes.
- **Preserved Core Exam Capabilities:**
  - Programme -> Course -> Subject -> Exam selection hierarchy preserved for both `NCLEX_RN` and `NCLEX_PN`.
  - Assessment Mode (`Exam`, `Test`, `Practice`) and Tutor / Review Mode distinctions preserved without altering backend scoring, timing, or answer submission (`/api/nexus/strata/assessment/exam/upserts`).
  - Live/DIY exam fetch (`GET /api/nexus/strata/assessment/exam?fetchtype=live|diy`) and results (`GET /api/nexus/strata/assessment/result`) remain authenticated, learner-owned, and pathway-isolated at the BFF.
- **SATA Exact Selection-Count Validation:**
  - Added `getRequiredSataSelectionCount()` and `validateSataSelectionCount()` in `src/lib/utils/exams/examContract.ts`.
  - Updated `src/app/web/(livexams)/partials/questiontypes/standalone/multipleSelect.tsx` so whenever a SATA question contract specifies an exact selection count (`exactSelectionCount`, `requiredSelectionCount`, `requiredSelections`, or `minSelections === maxSelections`), the UI displays a live requirement banner (`role="status"` / `role="alert"`), caps selection at the required count, and prevents calling `submitAnswer()` with an incorrect number of selections. Standard open-ended SATA questions remain unaffected.

---

## 2. Flashcards & Spaced Repetition (Phase K-08)

- **Preserved SM-2 Engine (`src/lib/learner/sm2Scheduler.ts` & `FlashcardsView.tsx`):**
  - Pathway-scoped curated decks (`NCLEX_RN` vs `NCLEX_PN`) with zero cross-pathway deck mixing.
  - Answer-reveal gate prevents rating before revealing the clinical rationale.
  - Full SM-2 recall scheduling (`Again`, `Hard`, `Good`, `Easy`) with due-card classification and in-flight submission locking.
- **Honest Persistence Contract:**
  - `POST /api/learner/flashcards` enforces `verifyLearnerSession(req)` + pathway binding and returns honest `HTTP 501` disclosing that `POST /api/castoline/strata/study/flashcards/review` is not yet exposed on the hosted backend.
  - `FlashcardsView.tsx` clearly communicates `In-Session SM-2 Mode` and never fabricates cross-device persisted history.

---

## 3. Study Hub & Document Viewer (Phase K-09)

- **Pathway-Scoped Clinical Study Hub (`src/components/dashboards/learner/StudyHubView.tsx`):**
  - Combines PrepFord's 7-domain clinical study guides with protected backend Strata documents loaded from `GET /api/nexus/strata/content/document?fetchtype=relative&pathway=NCLEX_RN|NCLEX_PN`.
  - Search, category filtering, loading/error states, and focus-managed `DocumentViewerModal.tsx` (with `/api/media/[...path]` HTTPS proxy sanitizing any legacy backend IP URLs) are verified and preserved.
  - Unauthenticated users receive clear sign-in guidance instead of silent failures.
