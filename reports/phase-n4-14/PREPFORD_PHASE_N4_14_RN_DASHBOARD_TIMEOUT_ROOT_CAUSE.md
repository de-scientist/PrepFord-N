# PREPFORD PHASE N.4.14 — RN DASHBOARD & BROWSER QA TIMEOUT ROOT CAUSE

**Phase:** N.4.14  
**Classification:** **5. SELECTOR DRIFT** (No runtime application defect)

---

## 1. Investigation Summary

### A. `/dashboards/nclex-rn` & `/dashboards/nclex-pn`
- In Phase N.4.13 (`2abdc077`), `/dashboards/nclex-rn` timed out waiting 15s for `[data-pathway="NCLEX_RN"]`.
- On the current `0c2075eb` baseline (`FrontendDashboardHub.tsx`), `/dashboards/nclex-rn` and `/dashboards/nclex-pn` both render `<div data-pathway={pathway}>` promptly (well within 15s), and `RN-DASH-02`, `RN-CAT-01`, `RN-WEAK-01`, and `PN-PARITY-01` all passed immediately.
- However, `RN-DASH-01` and `PN-DASH-01` failed with `TEST_ASSERTION_FAILURE` because `FrontendDashboardHub.tsx` (line 322) styles the clinical judgment step titles with Tailwind's `uppercase` class (`Step {s.step} — {s.title}`), causing Playwright's `innerText()` to return `"STEP 1 — RECOGNIZE CUES"` and `"STEP 1 — FOCUSED DATA COLLECTION"` while the test performed case-sensitive `.includes("Recognize Cues")` and `.includes("Focused Data Collection")`.

### B. `/dashboards/nclex-rn/vista/study/hub` & `/vista/study/flashcards`
- `npm run qa:browser` timed out at `tests/browser-qa.spec.ts:448` waiting 15,000ms for `[data-pathway="NCLEX_RN"]` on `/dashboards/nclex-rn/vista/study/hub`.
- Inspection of [`src/components/study/StudyLibraryWorkspace.tsx`](file:///C:/Users/gitau/Documents/PrepFord-N/src/components/study/StudyLibraryWorkspace.tsx) and [`src/components/study/FlashcardsWorkspace.tsx`](file:///C:/Users/gitau/Documents/PrepFord-N/src/components/study/FlashcardsWorkspace.tsx) (introduced in Phase N.5) confirmed:
  1. Neither component sets `data-pathway` on its root container; both render pathway-scoped headings (`NCLEX-RN Curriculum Hierarchy` / `Study Library & Clinical Guides` and `NCLEX-RN Flashcard Studio`).
  2. `StudyLibraryWorkspace.tsx` no longer has a `Protected Documents` tab; when unauthenticated under `LiveBackendProvider`, `listStudyResources` returns `[]` and renders `EmptyState` (`No matching study resources`).
  3. `FlashcardsWorkspace.tsx` fails closed when unauthenticated (`listFlashcardDecks` returns `[]`, rendering `No Flashcard Decks Available`), and when decks are present, rating buttons (`Again (1d)`, `Hard`, `Good`, `Easy`) are conditionally rendered only after clicking `Reveal Answer` (not disabled beforehand).
  4. Section 6 (`RESP-*` viewport checks) also waited for `[data-pathway]` across all 4 `qaRoutes` (including `study/hub` and `study/flashcards`).

---

## 2. Root Cause Classification

- **Category:** **5. SELECTOR DRIFT** (test selectors and copy assertions in [`tests/browser-qa.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/browser-qa.spec.ts) drifted behind the Phase N.5 workspace components).
- **Runtime Application Impact:** None. All routes returned HTTP 200 with zero `pageerror` events and zero unexpected 5xx responses. No `src/` files required modification.
