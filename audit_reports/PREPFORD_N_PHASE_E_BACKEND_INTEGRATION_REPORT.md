# PREPFORD-N — PHASE E BACKEND INTEGRATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Hosted Backend:** Castoline `.NET` API (`SKEW_LINE_DOTNET_BASE_URL` via `getBackendBaseUrl()` with Phase D HTTPS enforcement in production)
- **Date:** 2026-12-01

---

## 1. BFF Routes & Castoline Strata Integration Inventory

All browser calls remain strictly within PrepFord-N Next.js BFF routes (`/api/**`). Server-side tenant credentials (`x-site-key` via `getSiteHeaders()`) and backend base URLs are never exposed to client components.

| Hook / Service | Local BFF Route | Hosted Castoline Backend Endpoint | Auth & Ownership | Pathway Context | Error / Normalization Behavior |
|---|---|---|---|---|---|
| `useRelativeStrataAssessmentResults` (`assessmentService`) | `GET /api/nexus/strata/assessment/result?fetchtype=relative&pathway=...` | `/api/castoline/strata/assessment/exams/results/list/relative` | `verifyLearnerSession` (`401`/`403` fail-closed) + `userId` match | `NCLEX_RN` or `NCLEX_PN` validated & post-filtered | `redirect: "manual"`; reconciles `totalResults`; clears stale state on pathway change; exposes `isLoading` & `error` |
| `DiyExamCreationModal` (`strataService`) | `POST /api/nexus/strata/assessment/exam/diy` | `/api/castoline/strata/assessment/exams/diy/learning/store` | `verifyLearnerSession` (`401`/`403`) + backend subscription gate preserved | Required `NCLEX_RN` or `NCLEX_PN` (`segment` normalized) | Validates payload, mode, and question count (`1..300`); normalizes ASP.NET ProblemDetails; never logs raw bodies |
| `useNominalStrataExams` / `useDistinctStrataExams` | `GET /api/nexus/strata/assessment/exam?fetchtype=distinct\|nominal` | `/api/castoline/strata/assessment/exams/list/{distinct\|nominal}` | Session headers forwarded; admin-only mutations (`SEC-03`) | Authoritative Assessment/Course GUIDs (`nclexProgramIdentity.ts`) | Preserves Phase C `normalizeExamPayload` (`title`/`name` parity) |
| `useRelativeStrataPrograms` / `useDistinctStrataCourses` / `useDistinctStrataSubjects` | `GET /api/nexus/strata/learning/{program\|course\|subject}` | `/api/castoline/strata/learning/{programs\|courses\|subjects}/*` | Public read / Admin-only mutations (`SEC-03`) | Filtered by `TARGET_SEGMENT` (`NCLEX_RN` / `NCLEX_PN`) | Existing Castoline Strata hooks reused without competing state frameworks |
| `StudyHubView` | `GET /api/nexus/strata/content/document?fetchtype=relative&pathway=...` | `/api/castoline/strata/document/list/relative` | `verifyLearnerSession` (`401`/`403`); mutations require `verifyCatalogueMutationAuthorization` | `NCLEX_RN` or `NCLEX_PN` validated & post-filtered | Sanitizes raw backend IP URLs to `/api/media/...`; handles empty/error states gracefully |
| `DocumentViewerModal` | `GET /api/media/[...path]` | `/{path}` on backend | Forwards session headers + site headers; `redirect: "manual"` | Protected relative media path | Rejects path traversal (`..`, `\`, `://`) with `400`; sets `X-Content-Type-Options: nosniff` |
| `FlashcardsView` | `GET/POST /api/learner/flashcards` | Curated study guide source; backend persistence pending | `verifyLearnerSession` (`401`/`403`) | Required `NCLEX_RN` or `NCLEX_PN`; card prefix enforced | `GET` returns pathway-scoped decks (`persistenceSupported: false`); `POST` validates `answerRevealed` + rating, returns `501` with `computedSchedule` |
| `useDiscreteDominionSubscriptionPackages` | `GET /api/nexus/dominion/subscription/package` | `/api/castoline/dominion/subscription/*` | Session-scoped by backend | Filtered to `NCLEX_RN` or `NCLEX_PN` program GUID | Preserves Phase C `DEF-01` `parentTableName=program` default |

---

## 2. Missing Hosted Backend Contracts (Explicitly Documented — Not Fabricated)

Phase E did **not** fabricate fake endpoints or mock backend success for capabilities unsupported by the hosted Castoline `.NET` backend:

1. **Computerized Adaptive Testing (CAT) Engine:**
   - **Missing Contract:** `POST /api/castoline/strata/assessment/cat/sessions` & `POST /api/castoline/strata/assessment/cat/sessions/{id}/next` (IRT item selection & logit passing standard).
   - **Current Behavior:** Both RN and PN dashboards display an honest `Pending Backend` CAT status dialog with a direct launch button to the supported DIY Custom Test builder.
2. **SM-2 Flashcard Review Persistence:**
   - **Missing Contract:** `POST /api/castoline/strata/study/flashcards/review` and `GET /api/castoline/strata/study/flashcards/decks`.
   - **Current Behavior:** `POST /api/learner/flashcards` validates session, pathway, `answerRevealed`, and rating, computes the verified SM-2 schedule, and returns HTTP `501 Not Implemented` with `{ persistenceSupported: false, missingBackendContract }`. The UI transparently discloses in-session SM-2 mode.
3. **Server-Side Psychometric Readiness Theta:**
   - **Missing Contract:** `GET /api/castoline/strata/analytics/readiness?pathway=...`.
   - **Current Behavior:** Dashboard readiness indicator displays observed practice-exam average and pass rate when real results exist, and `"No Readiness Data Yet"` when 0 attempts exist.
4. **Native Backend Client-Needs Tagging on Results:**
   - **Missing Contract:** Explicit `clientNeedCode` (`MOC`/`COC`/`PHA`/`PHT`/etc.) field on `StrataExamResultItem`.
   - **Current Behavior:** `computeClientNeedsBreakdown()` maps real pathway-scoped result subject/course names to the authoritative RN or PN 8-category NCSBN taxonomy and marks unmapped categories `"Not yet assessed"`.
