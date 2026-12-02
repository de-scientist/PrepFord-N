# PREPFORD-N — PHASE E DATA ISOLATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Supported Pathways:** `NCLEX_RN` and `NCLEX_PN` only
- **Date:** 2026-12-01

---

## 1. Authoritative Pathway Identifiers

All Phase E server and client modules use the single canonical source of truth in `src/lib/config/nclexProgramIdentity.ts`:

| Pathway | Segment | Dashboard Slug | Program ID / GUID | Assessment ID / GUID | Primary Course ID / GUID |
|---|---|---|---|---|---|
| **NCLEX-RN** | `NCLEX_RN` | `nclex-rn` | `8` / `712cb755-999e-4e87-a6a9-b1cdcf67cda2` | `7` / `1068be22-8f41-444e-b794-d504752a1018` | `30` / `7efd419d-8d87-4bd3-b765-08b8acbaa65c` |
| **NCLEX-PN** | `NCLEX_PN` | `nclex-pn` | `7` / `f003919e-7865-4219-9948-559bc1b82d53` | `6` / `c517e71d-f2d6-43ad-b495-9449aa2ed163` | `40` / `6be437ca-8cc9-4908-bb67-bbe3392a793d` |

Out-of-scope tracks (`ATI_TEAS`, `HESI_A2`, `GED`, `CNA`, `PRE_NURSING`, `RN_NURSING`, `LPN_NURSING`, `CERTIFICATION`) are rejected by `validateNclexPathwayParam()` with HTTP `403 Forbidden`.

---

## 2. Server-Side Enforcement & Learner Ownership (`src/lib/auth/learnerAuthorization.ts`)

Every Phase E learner-facing BFF route enforces:
1. **Session Verification (`verifyLearnerSession`):** Requires non-empty `x-casto-line` and `x-casto-badge` headers and validates them against `/api/castoline/auth/system/user` with `redirect: "manual"`. Fails closed with `401 Unauthorized` on missing/expired sessions or 3xx redirects, and `403 Forbidden` on backend verification failures or network errors.
2. **Server-Side Pathway Validation (`validateNclexPathwayParam`):** Resolves requested pathways strictly to `"NCLEX_RN" | "NCLEX_PN"`. Rejects unknown or non-NCLEX tracks with `403 Forbidden`.
3. **Account-Level Pathway Binding Check:** When the backend user profile declares a `pathway`/`segment`, any request attempting to access the opposite pathway is rejected with `403 Forbidden` regardless of client-supplied query or body parameters.
4. **Record-Level Ownership & Pathway Filtering (`filterRecordsByLearnerPathway`):**
   - Verifies `String(record.userId) === String(learner.id)` whenever both identifiers are present.
   - Resolves each record's canonical pathway from `segment`, `programGuidId`, `assessmentGuidId`, `courseGuidId`, numeric IDs, or explicit `NCLEX-RN`/`NCLEX-PN` title markers.
   - Drops cross-pathway and out-of-scope records before returning JSON to the client, and recalculates `totalResults`.

---

## 3. Domain-by-Domain Isolation Matrix

| Domain | BFF Route / Module | Isolation Mechanism | Cross-Pathway Behavior |
|---|---|---|---|
| **Exam Results & Analytics** | `GET /api/nexus/strata/assessment/result` | `verifyLearnerSession` + `validateNclexPathwayParam` + `filterRecordsByLearnerPathway` | RN query strips PN & non-NCLEX results; PN query strips RN & non-NCLEX results; account-bound mismatch returns `403` |
| **Dashboard & Progress Hooks** | `useRelativeStrataAssessmentResults` | Passes `pathway` to BFF; clears stale state immediately on `pathway` change | Switching RN ↔ PN never retains stale records from previous pathway |
| **DIY Custom Test Launcher** | `POST /api/nexus/strata/assessment/exam/diy` | `verifyLearnerSession` + required `NCLEX_RN`/`NCLEX_PN` validation + sanitized `segment` | Rejects out-of-scope tracks (`403`), cross-pathway launches (`403`), invalid modes/counts (`400`); preserves backend subscription gates (`402`/`403`) |
| **Protected Study Documents** | `GET /api/nexus/strata/content/document` | `verifyLearnerSession` + `validateNclexPathwayParam` + `filterRecordsByLearnerPathway` + URL sanitization | Filters documents to requested pathway; rewrites raw IP backend URLs (`http://108.61.9.189:8008/...`) to `/api/media/...` |
| **Media Proxy** | `GET /api/media/[...path]` | Strict segment allowlist (`^[a-zA-Z0-9._-]+$`) + `redirect: "manual"` | Rejects `..`, backslashes, and protocol injection (`400`) |
| **SM-2 Flashcards** | `GET/POST /api/learner/flashcards` | `verifyLearnerSession` + required pathway + `nclex-rn:` / `nclex-pn:` card ID prefix verification | Submitting an `nclex-rn:` card under `NCLEX_PN` returns `403 Forbidden` |
| **Catalogue & Content Mutations** | `POST/PUT/DELETE` on `document` & `cognition` | `verifyCatalogueMutationAuthorization` (admin roles only) | Unauthenticated returns `401`; learner role returns `403` |

---

## 4. Verification Evidence

Automated tests in `tests/phase-e-learner-platform.test.ts`:
- `ISO-01`: Unauthenticated callers rejected (`401`); out-of-scope `HESI_A2` rejected (`403`).
- `ISO-02`: Mixed RN/PN/other-user/ATI_TEAS result set filtered strictly to authenticated learner's requested pathway, with `totalResults` reconciled.
- `ISO-03`: Server-bound `NCLEX_PN` learner attempting `pathway=NCLEX_RN` rejected with `403`.
- `LAUNCH-01`: DIY launcher rejects unauth (`401`), `ATI_TEAS` (`403`), invalid question count (`400`), and preserves backend `403` subscription gate.
- `STUDY-01` & `STUDY-02`: Document BFF isolates PN vs RN docs, blocks unauth mutations (`401`), strips backend IP URLs, and media proxy rejects path traversal (`400`).
- `SM2-02` & `SM2-03`: RN and PN flashcard decks carry distinct prefixes; cross-pathway review returns `403`.

---

## 5. Known Limitations & Backend Dependencies

1. **Hosted Backend Pathway Enforcement:** The hosted Castoline `.NET` `/api/castoline/strata/assessment/exams/results/list/relative` endpoint does not natively accept a `pathway` filter parameter. PrepFord-N enforces pathway filtering and ownership checks at the Next.js BFF layer; if a backend result record omits all pathway metadata (`segment`, `programGuidId`, `assessmentGuidId`, `courseGuidId`, `programId`, `title`), the BFF fails closed and excludes it from pathway-scoped views.
2. **Backend-Declared Learner Pathway:** If the hosted `/api/castoline/auth/system/user` endpoint does not populate a user-level `pathway` field, learners can navigate between `/dashboards/nclex-rn` and `/dashboards/nclex-pn`, and each dashboard remains strictly isolated to its own pathway data. Once the backend populates `user.pathway`, the BFF automatically enforces single-pathway account binding.
