# PrepFord-N Phase L.2 — Production Assessment Integrity, Backend Verification & Release Readiness Report

## 1. Executive Summary

Phase L.2 audited PrepFord-N's assessment infrastructure to determine whether it can safely deliver real NCLEX-RN and NCLEX-PN examinations, protect answer keys, enforce server-authoritative scoring, and preserve learner attempt integrity (Release Gate **F-02**).

**Key Findings:**
1. **Dual Assessment Architecture:** PrepFord-N currently contains two distinct assessment pathways:
   - **Path A (Phase K Frontend-Only Workspaces):** `/dashboards/nclex-{rn,pn}/vista/assessment/{cat,rat,standalone}` use `FrontendExamRunner` backed by `DevFixtureProvider` (`isSimulated = true`), which bundles `DEV_QUESTIONS` (including `correctOptionIds` and `rationale`) in client JS, scores in the browser, and persists attempts in `localStorage`. It is explicitly simulated and **not suitable for live protected examinations**.
   - **Path B (Hosted `.NET` Backend + Next.js BFF + Live Exam Engine):** `/api/nexus/strata/assessment/*`, `/dashboards/nclex-{rn,pn}/vista/assessment/exams/*`, and `/web/(livexams)/*` proxy to the configured hosted `.NET` backend (`SKEW_LINE_ACTIVE_BACKEND=dotnet`).
2. **Remediated BFF Integrity Gaps:** Investigation of Path B uncovered four concrete BFF security and integrity gaps—answer-key leakage in `exam?fetchtype=live|diy`, unauthenticated `GET` access on `question` and `section` endpoints, missing `redirect: "manual"` / 3xx rejection on `assessment`/`question`/`section`, and acceptance of client-forged scoring/identity fields plus missing server-side SATA validation on `exam/upserts`. All four were remediated and covered by 8 new regression tests.
3. **External Backend Reachability (`ETIMEDOUT`):** While `.env.local` configures `SKEW_LINE_ACTIVE_BACKEND=dotnet` with a production-compliant HTTPS URL and `SKEW_LINE_APP_KEY`, outbound network probes to the hosted `.NET` backend timed out (`TypeError: fetch failed`, `AggregateError: ETIMEDOUT`) from this environment. Consequently, live `.NET` question delivery, server-side `.NET` scoring, attempt persistence, and backend subscription enforcement remain **UNVERIFIABLE** in this environment.

**Explicit F-02 Disposition:** **OPEN (PARTIALLY VERIFIED / EXTERNAL DEPENDENCY)** — BFF boundaries are now hardened and verified via mocked integration tests and production-mode unauthenticated checks, but live `.NET` provider behavior and end-to-end authenticated exam execution could not be verified due to `ETIMEDOUT`.

**Final Release Classification:** **CONDITIONAL PASS — REMAINING EXTERNAL DEPENDENCIES** (Production release for real NCLEX-RN/PN examinations is **NOT approved** until F-02 external dependencies are verified against the live `.NET` backend and simulated `DevFixtureProvider` workspaces are either wired to a live server-authoritative provider or gated behind a non-production boundary).

---

## 2. Verified Repository Baseline

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch:** `main`
- **Verified Starting Commit:** `4b6f67d47794a601f5343284d80e9b1e7211de2f` (`fix: remediate Phase L.1 frontend release blockers`)
- **Remotes:** `origin` (`de-scientist/PrepFord-N.git`) and `upstream` (`rhenisstate-stack/PrepFord.git`), both synchronized at `4b6f67d47794a601f5343284d80e9b1e7211de2f`.
- **Starting Working Tree:** Clean (`nothing to commit, working tree clean`).
- **Environment Safeguard:** `.env.local` secret values (`SKEW_LINE_APP_KEY`, raw backend URLs) were never read or printed. Non-sensitive transport metadata was verified via `getBackendTransportStatus()` and `GET /api/system/backends`.

---

## 3. Assessment Architecture Map

| Layer | Path A: Frontend-Only Simulated Workspaces | Path B: Hosted `.NET` BFF + Live Exam Engine |
|---|---|---|
| **UI Routes** | `/dashboards/nclex-rn/vista/assessment/{cat,rat,standalone}`<br>`/dashboards/nclex-pn/vista/assessment/{cat,rat,standalone}` | `/dashboards/nclex-rn/vista/assessment/exams/*`<br>`/dashboards/nclex-pn/vista/assessment/exams/*`<br>`/web/nclex-{rn,pn}/vista/exam/(layout)/*` |
| **Client Components** | `CatWorkspace`, `RatWorkspace`, `StandAloneWorkspace`, `FrontendExamRunner` | `StrataExamsPage`, `LiveStrataExamProvider`, `QuestionTypes`, `QuestionToolbar` |
| **Data Service / Hooks** | `getFrontendDataService()` → `DevFixtureProvider` (`isSimulated = true`) | `strataService`, `examService`, `assessmentService`, `useLiveStrataExam` |
| **BFF API Routes** | None (`setFrontendDataProvider` is never called) | `/api/nexus/strata/assessment/{assessment,exam,exam/diy,exam/upserts,question,section,result}` |
| **Authoritative Backend** | Browser memory + `localStorage` (`prepford_phase_k_dev_demo_state_v1`) | Hosted `.NET` (`SKEW_LINE_ACTIVE_BACKEND=dotnet`, HTTPS configured) |
| **Answer-Key Location** | `DEV_QUESTIONS` in client JS bundle | `.NET` backend (`questionCorrectAnswers`, `cells[].isCorrect`, `options[].explanation`) |

---

## 4. End-to-End Assessment Lifecycle

1. **Authentication:**
   - *Path B:* `verifyLearnerSession(req)` validates `x-casto-line` and `x-casto-badge` against `/api/castoline/auth/system/user` with `redirect: "manual"`, failing closed on `3xx`, `401`, HTML, or malformed JSON.
   - *Path A:* `DevFixtureProvider` auto-loads `DEV_USER_PROFILES.learner_rn` in browser memory.
2. **Exam Selection:**
   - *Path B:* `GET /api/nexus/strata/assessment/exam?fetchtype=distinct|absolute` enforces NCLEX-RN/PN scope via `nclexProgramIdentity.ts`.
3. **Attempt Creation:**
   - *Path B (DIY):* `POST /api/nexus/strata/assessment/exam/diy` verifies learner session, validates NCLEX-RN/PN pathway binding, mode, and question count (`1..300`), and proxies to `/api/castoline/strata/assessment/exams/diy/learning/store`.
4. **Question Delivery:**
   - *Path B:* `GET /api/nexus/strata/assessment/exam?fetchtype=live|diy` verifies learner session and proxies to `/list/live` or `/list/diy/live`. **Phase L.2 fix:** `stripAnswerKeysFromExamSession()` now strips `questionCorrectAnswers`, `questionOptions[].explanation`, and `questionMatrices[].cells[].{isCorrect, scoreWeight, explanation}` unless in `tutor` mode or a verified submitted `review` mode.
5. **Answer Submission & Server Validation:**
   - *Path B:* `examService.submitAnswer()` posts to `POST /api/nexus/strata/assessment/exam/upserts`. **Phase L.2 fix:** `validateUpsertPayloadIntegrity()` rejects client-forged scoring/correctness/identity fields, validates `submissionType` ↔ `actionGroup`, requires exam/question IDs, and enforces server-side SATA validation.
6. **Server Scoring & Result Persistence:**
   - *Path B:* Handled inside the hosted `.NET` backend upon `ActionExamSubmit` (`ExamLifecycle`). **UNVERIFIABLE** live due to `ETIMEDOUT`.
7. **Results Retrieval:**
   - *Path B:* `GET /api/nexus/strata/assessment/result` verifies learner session, enforces NCLEX-RN/PN pathway isolation, strips client identity override params, and filters returned result groups to the authenticated learner (`matchRecordOwner`).

---

## 5. Provider Integration Findings

| Finding | Status | Evidence |
|---|---|---|
| Active backend selector (`dotnet`) & HTTPS transport compliance | **VERIFIED** | `GET /api/system/backends` returned `active: "dotnet"`, `productionCompliant: true`, `isHttps: true`. |
| Live `.NET` backend reachability & real question delivery | **UNVERIFIABLE** | Outbound probes to `.NET` backend endpoints failed with `TypeError: fetch failed` (`AggregateError: ETIMEDOUT`). |
| `DevFixtureProvider` isolation from BFF | **VERIFIED** | Automated test confirms zero BFF routes under `src/app/api/nexus/strata/assessment/` import `devFixtures` or `devFixtureProvider`. |
| `FrontendDataProvider` live backend adapter | **FAILED (Known Demo Gap)** | `src/lib/frontend-data/service.ts` hardcodes `DevFixtureProvider`; `setFrontendDataProvider` has no production caller. |

---

## 6. Answer-Key Protection Findings

- **Remediated Vulnerability (BFF Live Exam Payload):** `StrataExamSessionResponse` from `/api/castoline/strata/assessment/exams/list/live` includes `questionCorrectAnswers`, `questionOptions[].explanation`, and `questionMatrices[].cells[].{isCorrect, scoreWeight, explanation}`. Previously, `exam/route.ts` forwarded all of these to the browser unconditionally.
- **Remediation Applied:** Added `stripAnswerKeysFromExamSession()` in `src/lib/security/assessmentIntegrity.ts` and wired it into `GET /api/nexus/strata/assessment/exam` for `fetchtype=live` and `fetchtype=diy`.
  - Assessment/exam/practice modes receive `questionCorrectAnswers: []` and stripped option/matrix explanations and `isCorrect` flags.
  - Tampered `dynamicExamMode=review` on an unsubmitted exam (`!hasSubmittedExamAttempt(data)`) also receives stripped payloads.
  - Only `tutor` mode or `review` mode with a submitted attempt preserves answer keys for learner feedback/review.
- **Remediated Vulnerability (`question/route.ts`):** `GET /api/nexus/strata/assessment/question` now strips answer keys via `stripAnswerKeysFromQuestionList()`.
- **Remaining Limitation:** `tutor` mode in `(livexams)` still reads `questionCorrectAnswers` from the initial session payload; moving `tutor` mode to a per-question server check endpoint requires `.NET` backend support. `DevFixtureProvider` (`Path A`) still bundles `DEV_QUESTIONS` with `correctOptionIds` in client JS.

---

## 7. Server-Authoritative Scoring Findings

- **Remediated BFF Gap (`exam/upserts/route.ts`):** Previously forwarded arbitrary client JSON keys directly to the `.NET` backend. Now `validateUpsertPayloadIntegrity()` rejects (`400 Bad Request`) any request containing `isCorrect`, `score`, `scoreWeight`, `totalScore`, `percentage`, `passed`, `correctCount`, `allowPartialCredit`, `validationRules`, `userId`, `userGuidId`, or `learnerId`.
- **Server-Side SATA Enforcement:** `validateUpsertPayloadIntegrity()` rejects empty (`[]`), non-array, duplicate-option, and count-mismatched (`requiredSelectionCount`) SATA submissions for `ActionMultipleSelect` and `ActionCaseBasedMultipleSelect` with `400 Bad Request`.
- **Hosted `.NET` Scoring Engine:** **UNVERIFIABLE** due to `ETIMEDOUT` against the `.NET` backend.

---

## 8. Attempt Lifecycle Findings

- **Verified in BFF:**
  - `exam/upserts/route.ts` authenticates every lifecycle/answer call (`ActionExamPause`, `ActionExamResume`, `ActionExamTerminate`, `ActionExamSubmit`, `ActionExamDuration`) via `verifyLearnerSession(req)`.
  - `result/route.ts` enforces learner ownership (`matchRecordOwner`) and pathway isolation (`NCLEX_RN` vs `NCLEX_PN`), stripping client-supplied `userId`/`guidId` query overrides.
- **Unverifiable (External `.NET` Backend):** Server-side duplicate submission idempotency, attempt expiration/timeout enforcement, and cross-account attempt access rejection inside the `.NET` database could not be tested live due to `ETIMEDOUT`.

---

## 9. Subscription Enforcement Findings

- **Client-Side Guard:** `useExamAccessGuard.tsx` and `classic/page.tsx` (`resolveSubscriptionAccess`) check active paid subscriptions for `strata_programs` / `strata_courses`.
- **BFF Boundary:** `exam/diy/route.ts` and `exam/route.ts` (`live`/`diy`) require authenticated learner sessions and forward `x-casto-line` / `x-casto-badge` to the `.NET` backend.
- **Server-Side Subscription Enforcement:** **UNVERIFIABLE** live due to `ETIMEDOUT`; whether the `.NET` backend rejects direct API calls from unsubscribed or payment-failed accounts must be verified against the live `.NET` environment.

---

## 10. Security & Failure-Testing Results

| Scenario | Result | Verification Method |
|---|---|---|
| Unauthenticated `question`, `section`, `exam?fetchtype=live\|diy`, `result`, `exam/upserts` | **PASS (`401`)** | Automated tests + live production `next start` HTTP checks on port 4174 |
| Answer-key leakage in `exam?fetchtype=live` (assessment mode & unsubmitted `review`) | **PASS (Stripped)** | Automated test `Phase L.2 (KEY-01)` |
| Answer-key leakage in `question?fetchtype=absolute` | **PASS (Stripped)** | Automated test `Phase L.2 (KEY-03)` |
| Client-forged `isCorrect`, `score`, `scoreWeight`, `totalScore`, `percentage`, `passed`, `userId` | **PASS (`400`, blocked)** | Automated test `Phase L.2 (SCORE-01)` |
| Server-side SATA empty / duplicate / non-array / exact-count mismatch | **PASS (`400`, blocked)** | Automated test `Phase L.2 (SATA-01)` |
| Cross-pathway `NCLEX_PN` → `NCLEX_RN` result access | **PASS (`403`, blocked)** | Automated test `Phase L.2 (ISO-01)` |
| `3xx` backend session redirect handling across `assessment`, `question`, `section`, `exam`, `result`, `upserts` | **PASS (`401`, fail-closed)** | Code inspection + `redirect: "manual"` enforcement |
| Live `.NET` backend timeouts / outages | **VERIFIED (Handled)** | Probe confirmed `ETIMEDOUT` caught cleanly; BFF returns `500`/normalized error without leaking secrets |

---

## 11. Files Changed and Reasons

1. **[assessmentIntegrity.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/security/assessmentIntegrity.ts)** *(New)* — Pure server-side helpers: `stripAnswerKeysFromExamSession`, `stripAnswerKeysFromQuestionList`, `hasSubmittedExamAttempt`, and `validateUpsertPayloadIntegrity`.
2. **[exam/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/nexus/strata/assessment/exam/route.ts)** — Strips answer-key fields on `fetchtype=live` and `fetchtype=diy` unless in `tutor` mode or submitted `review` mode.
3. **[exam/upserts/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/nexus/strata/assessment/exam/upserts/route.ts)** — Enforces `validateUpsertPayloadIntegrity` (forged-field rejection, `submissionType` validation, required IDs, server-side SATA validation).
4. **[question/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/nexus/strata/assessment/question/route.ts)** — Added `verifyLearnerSession(req)` on `GET`, 3xx redirect rejection, and `stripAnswerKeysFromQuestionList` on `GET`.
5. **[section/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/nexus/strata/assessment/section/route.ts)** — Added `verifyLearnerSession(req)` on `GET` and 3xx redirect rejection.
6. **[assessment/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/nexus/strata/assessment/assessment/route.ts)** — Added `redirect: "manual"` and 3xx redirect rejection.
7. **[phase-l2-assessment-integrity.test.ts](file:///c:/Users/gitau/Documents/PrepFord-N/tests/phase-l2-assessment-integrity.test.ts)** *(New)* — 8 focused Phase L.2 assessment-integrity and security regression tests.

---

## 12. API Contract Changes

No breaking changes to existing legitimate API contracts.
- `GET /api/nexus/strata/assessment/question` and `GET /api/nexus/strata/assessment/section` now require `x-casto-line` and `x-casto-badge` learner session headers (`401` if absent/invalid).
- `GET /api/nexus/strata/assessment/exam?fetchtype=live|diy` returns `questionCorrectAnswers: []` and omits `explanation`/`isCorrect`/`scoreWeight` in non-tutor, non-submitted-review modes.
- `POST /api/nexus/strata/assessment/exam/upserts` rejects (`400`) requests containing forbidden client-forged scoring/identity fields or invalid SATA payloads.

---

## 13. Test Results

| Check | Command | Result |
|---|---|---|
| Focused Phase L.2 Integrity Tests | `npx tsx --import ./tests/register-server-only.mjs --test tests/phase-l2-assessment-integrity.test.ts` | **Passed: 8/8** |
| Full Test Suite | `npm test` | **Passed: 120/120** |
| ESLint | `npm run lint` | **Passed: 0 warnings, 0 errors** |
| TypeScript | `npx tsc --noEmit` | **Passed: exit code 0** |
| Production Build | `npm run build` | **Passed: 461/461 static pages generated** |
| Production HTTP Auth & Route Check | `next start -p 4174` | **Passed: all 7 BFF routes returned `401` unauthenticated; RN/PN exam pages returned `200` with `X-Frame-Options: DENY`** |

---

## 14. Build, Deployment & Dependency Readiness

- **Production Build:** Compiles cleanly (`next build`, 461 static pages, Middleware `34.6 kB`).
- **Production Dependency Audit (`npm audit --omit=dev`):** Reports **19 advisories** (**2 critical**: `next`, `next-auth`; **14 high**: `@tiptap/core`, `axios`, `form-data`, `happy-dom`, `js-cookie`, `linkify-it`, `markdown-it`, `nanoid`, `postcss`, `preact`, `prosemirror-view`, `sharp`, `source-map-js`, `ws`; **3 moderate**: `follow-redirects`, `uuid`, `yaml`). No broad dependency upgrades were performed without compatibility analysis.

---

## 15. Outstanding Blockers

1. **Live `.NET` Backend Unreachable (`ETIMEDOUT`):** Cannot verify live question delivery, `.NET` server-side scoring, attempt lifecycle idempotency/expiration, or `.NET` subscription enforcement from this offline/restricted environment.
2. **Phase K `DevFixtureProvider` Workspaces (`/dashboards/nclex-{rn,pn}/vista/assessment/{cat,rat,standalone}`):** Still backed by client-side `DEV_QUESTIONS` and `localStorage` rather than a server-authoritative backend provider.
3. **Tutor Mode Per-Question Check Endpoint:** `(livexams)` tutor mode still relies on `questionCorrectAnswers` in the session payload; a dedicated server-side check-answer endpoint on `.NET` is recommended for full zero-key delivery in tutor mode.

---

## 16. Explicit F-02 Disposition

**F-02 Status: OPEN (Remediated at BFF Boundary; Live Provider Verification Pending)**
The Next.js BFF now enforces answer-key stripping, authentication on question/section bank reads, and rejection of client-forged scoring/identity and invalid SATA payloads. However, F-02 cannot be closed until the hosted `.NET` backend is reachable and tested end-to-end with authenticated RN/PN learner accounts.

---

## 17. Production Release Recommendation

**CONDITIONAL PASS — REMAINING EXTERNAL DEPENDENCIES**

PrepFord-N's BFF assessment-integrity controls are sound and verified, but **production release for real NCLEX-RN and NCLEX-PN examinations is NOT approved** until:
1. Authenticated end-to-end testing is executed against the live `.NET` backend (`SKEW_LINE_DOTNET_BASE_URL`) verifying real question delivery, server-authoritative scoring, duplicate/expired attempt handling, and server-side subscription enforcement.
2. `/dashboards/nclex-{rn,pn}/vista/assessment/{cat,rat,standalone}` are either wired to a live server-authoritative `FrontendDataProvider` or explicitly gated/disabled in production.
3. Critical `next` and `next-auth` dependency advisories are evaluated and patched in a dedicated dependency-upgrade pass.
