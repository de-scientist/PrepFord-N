# PREPFORD-N — SHARED GLOBAL SEARCH IMPLEMENTATION REPORT

**Date:** 2026-12-17  
**Phase:** Phase Seven — Global Search: Shared Engine, Brand-Specific Presentation  

---

## 1. Architecture Summary

- **Existing Search Engine Preserved:** `src/lib/services/seek/seekService.ts` (live search, suggestions, history, clear history, advanced modes `core`/`absolute`/`distinct`, 28 scopes, pagination, duration & totals) remains completely intact.
- **Consolidated Shared UI & Config:**
  - `src/components/search/seekBrandConfig.ts`: Centralizes `resolveSeekDashboard` (RN/PN pathway-aware routing), `buildSeekHref`, `SEEK_EXAM_MODES`, `SEEK_LATEST_WORDS`, `SEEK_CARD_TONES`, `toneFor`, `timeAgo`, and `SeekBrandTheme` with:
    - `PREPFORD_SEEK_THEME` (`#0A6265`, `#193B42`, `#F1F6F4`, `#D6E9E3`)
    - `QUIZNURSE_SEEK_THEME` (`indigo-600` / `slate-50` — zero PrepFord colors or copy)
  - `src/components/search/SeekResultCard.tsx`: Shared result card preserving featured stars, `New` badge, question counts, breadcrumb trails, mode selector, `Open`, `Share`, `Copy`, keyboard `Enter` navigation, and hover prefetch.
- **Consumers Unified:**
  - `src/components/common/modals/seek/SeekModal.tsx` (removed 265 lines of duplicated `ResultCard` & helpers; accepts `theme?: SeekBrandTheme`, defaulting to `PREPFORD_SEEK_THEME`).
  - `src/app/(web)/pages/seek/page.tsx` (removed 271 lines of duplicated `ResultCard` & helpers; uses `SeekResultCard` + `PREPFORD_SEEK_THEME`).
  - `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx` (added PrepFord-branded Search trigger button + `<SeekModal>` inside learner dashboards).
- **QuizNurse Compatibility:**
  - QuizNurse (`C:\Users\gitau\Documents\Nurvia-Prep`) shares the same `seekService` contract and can consume `SeekModal` / `SeekResultCard` with `theme={QUIZNURSE_SEEK_THEME}` without any PrepFord branding leakage.

---

## 2. Verification

- Verified via `tests/shared-global-search.test.ts`.
