# PREPFORD PHASE N.5 — FLASHCARD REDESIGN AND REPAIR REPORT

## 1. Root Causes Identified

1. **Missing Multi-Card Navigation**: `FlashcardsWorkspace.tsx` only advanced `cardIndex` after clicking "Reveal Answer" and submitting an SM-2 recall rating; there were no **Previous** or **Next** controls for browsing cards in a section.
2. **Live Deck Title Mapping Bug**: `LiveBackendProvider.listFlashcardDecks` read `d.title` and `d.description`, whereas `/api/learner/flashcards` (`buildPathwayCuratedDecks`) returns `d.name`, `d.categoryTitle`, and `d.difficulty`, causing all live decks to render as `"Flashcard Deck"`.
3. **Live Mode Crash on Rating/Creation**: In live mode (`!isSimulated`), `handleRate`, `handleCreateDeck`, and `handleAddCard` called `LiveBackendUnavailableProvider` methods that throw `LiveProviderUnavailableError`.

## 2. Implemented Fixes

- Added accessible **Previous** and **Next** buttons (`aria-label="Previous flashcard"`, `aria-label="Next flashcard"`) with boundary disabling (`safeIndex <= 0`, `safeIndex >= totalCards - 1`) and keyboard navigation (`ArrowLeft`, `ArrowRight`, `Space` to flip).
- Added card position indicator (`Card X of Y`) and `ProgressBar` plus a **Show Prompt / Reveal Answer** toggle.
- Fixed `LiveBackendProvider.listFlashcardDecks` to map `d.title ?? d.name` and `d.description ?? [categoryTitle, difficulty].join(" · ")`.
- Updated `handleRate` in `FlashcardsWorkspace.tsx` to compute SM-2 intervals in-session via `computeSm2Schedule` when running in live mode (with an honest session-only notice), while preserving `DevFixtureProvider` persistence in dev mode.
- Gated dev-only deck/card creation forms to `isSimulated` mode.

## 3. Verification Status

- **Automated Verified**: `N5-FLASH-01` in `tests/phase-n5-evolution.test.ts`.
