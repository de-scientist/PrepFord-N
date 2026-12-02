# PREPFORD-N — PHASE F PATHWAY & LEARNER ISOLATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Supported Pathways:** `NCLEX_RN` and `NCLEX_PN` only
- **Date:** 2026-12-01

---

## 1. Isolation Boundary Verification Matrix

| Scenario | Enforcement Layer | Verification Method | Actual Result | Verdict |
|---|---|---|---|---|
| 1. RN learner requests PN analytics | `GET /api/nexus/strata/assessment/result` (`verifyLearnerSession` + account pathway check + `filterRecordsByLearnerPathway`) | Automated unit/route test (`ISO-02`, `ISO-03`) | Returns `403 Forbidden` when server profile binds learner to `NCLEX_RN`; otherwise strictly filters records to `NCLEX_PN` with zero RN bleed | **PASS** |
| 2. PN learner requests RN analytics | `GET /api/nexus/strata/assessment/result` | Automated unit/route test (`ISO-03`) | Server-bound `NCLEX_PN` learner requesting `pathway=NCLEX_RN` rejected with `HTTP 403` | **PASS** |
| 3. Manipulated pathway query parameter (e.g., `ATI_TEAS`, `HESI_A2`, `GED`) | `validateNclexPathwayParam()` in `learnerAuthorization.ts` | Automated test (`ISO-01`, `LAUNCH-01`) + Live browser BFF request (`BFF-ISO-02`) | Rejected with `HTTP 403 Forbidden` before upstream call | **PASS** |
| 4. Pathway context change without full reload | `useRelativeStrataAssessmentResults.tsx` + `FlashcardsView.tsx` + `StudyHubView.tsx` | Source inspection of `useEffect([pathway, ...])` | Hooks immediately reset `data`/`decks`/`documents` to empty state on `pathway` dependency change before fetching | **PASS** |
| 5. Navigating between RN and PN routes | `/dashboards/nclex-rn` vs `/dashboards/nclex-pn` | Live Chromium QA (`RN-DASH-01`, `PN-DASH-01`) | RN renders `MOC`, `PHA`, 6-step NCJMM with zero PN strings; PN renders `COC`, `PHT`, 4-step PN cycle with zero RN strings | **PASS** |
| 6. Cross-pathway protected document access | `GET /api/nexus/strata/content/document` | Automated test (`STUDY-01`) + Live BFF check (`BFF-DOC-01`) | Unauthenticated returns `401`; authenticated PN request filters out RN docs and strips raw backend IP URLs | **PASS** |
| 7. Cross-pathway flashcard retrieval/review | `GET/POST /api/learner/flashcards` | Automated test (`SM2-02`, `SM2-03`) + Live BFF check (`BFF-FC-01`) | Unauthenticated returns `401`; submitting `nclex-rn:` card under `NCLEX_PN` returns `403 Forbidden` | **PASS** |
| 8. Spoofing another learner ID (account destruction / exam upsert) | `POST /api/auth/account/destroy`, `POST /api/nexus/strata/assessment/exam/upserts` | Automated Phase F tests (`DEF-F-01`, `DEF-F-04`) | Unauthenticated returns `401`; caller attempting to destroy victim `guidId`/`email` rejected with `403` | **PASS** |
| 9. Accessing another account's assessment results | `filterRecordsByLearnerPathway` (`String(record.userId) === String(learner.id)`) | Automated test (`ISO-02`) | Other learner's records evicted from returned array and `totalResults` reconciled | **PASS** |
| 10. Stale cached data across pathway switches | Client React state reset + pathway-keyed BFF queries | Source inspection (`useRelativeStrataAssessmentResults.tsx`, `FlashcardsView.tsx`) | State cleared synchronously on pathway change; no shared global mutable store mixes RN and PN results | **PASS** |

---

## 2. Server-Side Authorization Independence

All isolation boundaries are enforced server-side inside Next.js BFF Route Handlers (`src/app/api/**`), never relying on hidden buttons or frontend navigation guards:
- `GET /api/nexus/strata/assessment/result`
- `POST /api/nexus/strata/assessment/exam/diy`
- `POST /api/nexus/strata/assessment/exam/upserts`
- `GET/POST/PUT/DELETE /api/nexus/strata/content/document`
- `GET/POST/PUT/DELETE /api/nexus/strata/content/cognition`
- `GET/POST /api/learner/flashcards`
- `GET /api/media/[...path]`
- `POST /api/auth/account/destroy`
- `POST/PUT/DELETE` across all 26 Strata catalogue/institution/main routes, `users/seed`, `users/controls/session`, and `system/license`.

## 3. Residual External Dependency

Live authenticated cross-pathway browser testing using real RN and PN accounts against the hosted Castoline `.NET` backend remains **UNEXECUTED** because no test credentials (`PREPFORD_QA_RN_*`, `PREPFORD_QA_PN_*`) were supplied and the hosted `.NET` backend has not yet completed Phase D HTTPS/TLS migration.
