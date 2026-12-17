# PrepFord-N Phase L.2.1 — Independent Security Verification, BFF Hardening & Simulated Provider Isolation Report

## 1. Executive Summary

Phase L.2.1 independently audited, challenged, and hardened the assessment-integrity controls introduced in Phase L.2 across PrepFord-N's Next.js BFF, submission/SATA validation layer, simulated frontend provider boundary, and production dependencies.

**Verification & Remediation Summary:**
- **Implemented & Independently Verified:**
  1. **Eliminated Tutor Mode URL-Parameter Bypass:** `GET /api/nexus/strata/assessment/exam?fetchtype=live|diy` previously trusted the client-supplied `?dynamicExamMode=tutor` query parameter to skip answer-key stripping. It now enforces `requireServerTutorClaim: true`, requiring the server-returned session (`data.exam.selectedMode === "Tutor"` and enabled in `data.modes`) to authorize Tutor disclosure.
  2. **Hardened Review Mode Authorization:** Fixed `hasSubmittedExamAttempt()` so `action.isAttempted === true` on non-submission actions (e.g., `ActionExamPause`) no longer unlocks Review keys; explicitly rejected `InProgress`, `Paused`, `Expired`, `Failed`, `Abandoned`, and `Cancelled` statuses; and enforced `design.reviewable !== false`.
  3. **Recursive Answer-Key & Section Sanitization:** Expanded `assessmentIntegrity.ts` to recursively strip top-level and nested `correctOptionIds`, `correctAnswer`, `correctAnswers`, `isCorrect`, `scoreWeight`, `totalScore`, `correctCount`, `rationale`, `clinicalTakeaway`, `explanation`, `hint`, `subQuestions`, and matrix/option fields across `exam/route.ts`, `question/route.ts` (both list and single-item payloads), and `section/route.ts` (previously unsanitized on `GET`).
  4. **Exam Session Ownership & Pathway Isolation:** Added `matchRecordOwner`, `resolveRecordNclexPathway`, and `stripClientIdentityParams` enforcement to `exam/route.ts` (`fetchtype=live|diy`), `section/route.ts`, and `question/route.ts`.
  5. **Nested Forged Field & Strict SATA Validation:** Updated `validateUpsertPayloadIntegrity()` to recursively reject forged scoring/identity fields (including camelCase and snake_case variants inside nested objects/arrays) and enforce strict SATA option-ID typing, normalized deduplication (`[101, "101"]`), and positive-integer `requiredSelectionCount` validation.
  6. **Simulated Provider Isolation:** Updated `src/lib/frontend-data/service.ts` so `NODE_ENV === "production"` defaults to `LiveBackendUnavailableProvider` (`isSimulated = false`, all capabilities `false`) and rejects `DevFixtureProvider` activation via `setFrontendDataProvider()`. Updated `CatWorkspace`, `RatWorkspace`, and `StandAloneWorkspace` to display an honest unavailable `ErrorState` rather than substituting `DEV_QUESTIONS` when the live provider is unavailable.
  7. **Critical Dependency Remediation:** Patched `next` (`15.5.19` → `15.5.29`), `next-auth` (`4.24.11` → `4.24.15`), and `axios` (`1.11.0` → `1.22.0`), reducing production advisories from **19 (2 critical, 14 high, 3 moderate)** to **14 (0 critical, 12 high, 2 moderate)**.
- **Unverifiable (External Dependency — F-02 Remains OPEN):**
  - Live `.NET` question delivery, server-authoritative `.NET` scoring, attempt persistence/idempotency, and `.NET` subscription enforcement remain **UNVERIFIABLE** in this environment because the configured `.NET` backend is unreachable (`ETIMEDOUT`).

**Release Classification:** **CONDITIONAL PASS — EXTERNAL DEPENDENCIES REMAIN** (F-02 remains **OPEN**; production release for live NCLEX-RN/PN examinations is **NOT approved** until live `.NET` backend integration is independently verified).

---

## 2. Verified Git Baseline

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch:** `main`
- **Latest Committed Baseline (`HEAD`):** `4b6f67d47794a601f5343284d80e9b1e7211de2f`
- **Remotes:** `origin` (`https://github.com/de-scientist/PrepFord-N.git`), `upstream` (`https://github.com/rhenisstate-stack/PrepFord.git`)
- **Working Tree:** Local Phase L.2 and Phase L.2.1 changes remain uncommitted as required (no `git add .`, no commit/push).

---

## 3. Independent BFF Security Findings

| Route / Module | Phase L.2 State | Phase L.2.1 Finding | Disposition |
|---|---|---|---|
| `exam/route.ts` (`live`/`diy`) | Stripped keys using client `?dynamicExamMode` | Client `?dynamicExamMode=tutor` bypassed stripping; missing `matchRecordOwner` & `stripClientIdentityParams` | **Remediated & Verified** |
| `section/route.ts` (`GET`) | Added auth + 3xx rejection | Did **not** strip answer keys from returned sections/questions; did not strip client identity params | **Remediated & Verified** |
| `question/route.ts` (`GET`) | Stripped `items` / `questions` arrays | Missed single-object responses (`data` as a question) and nested `subQuestions`; did not strip identity params | **Remediated & Verified** |
| `assessment/route.ts` | Added `redirect: "manual"` + 3xx rejection | NCLEX scope filtering on `absolute` and `distinct` verified | **Independently Verified** |
| `result/route.ts` | Verified learner ownership & pathway isolation | Verified `matchRecordOwner` on `users` groups, `pathway` isolation, and `stripClientIdentityParams` | **Independently Verified** |
| `exam/diy/route.ts` | Verified learner session, pathway, mode, count | Verified auth, 3xx rejection, pathway binding, and `1..300` bounds | **Independently Verified** |
| `exam/upserts/route.ts` | Top-level forbidden key + basic SATA check | Missed nested forged fields, snake_case variants, mixed-type SATA duplicates, and invalid `requiredSelectionCount` | **Remediated & Verified** |

---

## 4. Answer-Key Disclosure Analysis

- **Strategy:** Denylist of protected answer-key, scoring, and rationale fields applied recursively across question objects, options (`questionOptions`, `options`), matrices (`questionMatrices`, `matrices`), nested sub-questions (`subQuestions`, `caseQuestions`, `childQuestions`, `questions`, `items`), section payloads, and exam summary metadata (`totalScore`, `correctCount`, `scoreWeight`, `percentage`, `passed`, `isPassed`).
- **Verified Behaviors:**
  - `questionCorrectAnswers` is normalized to `[]`.
  - Top-level and nested `correctOptionIds`, `correctAnswer`, `correctAnswers`, `isCorrect`, `scoreWeight`, `rationale`, `clinicalTakeaway`, `explanation`, `hint`, `explanationImage` are deleted.
  - Option-level `explanation`, `isCorrect`, `scoreWeight` and matrix-cell `isCorrect`, `scoreWeight`, `explanation` are deleted.
  - Single-object, array, `items`, `questions`, `results`, and `section` payloads are all sanitized; malformed/null inputs fail safely without throwing.

---

## 5. Tutor and Review Authorization Findings

- **Tutor Mode Bypass (Fixed):** Previously, `stripAnswerKeysFromExamSession(data, { mode: dynamicExamMode })` trusted `?dynamicExamMode=tutor` from the client URL. Now `exam/route.ts` passes `requireServerTutorClaim: true`, so `isServerAuthorizedTutorSession(data)` only permits Tutor keys when the **server-returned** `data.exam.selectedMode` is `"tutor"` and `data.modes` does not disable `"tutor"`.
- **Review Mode Hardening (Fixed):** Previously, `hasSubmittedExamAttempt()` returned `true` if any `examAction` had `isAttempted === true` (including `ActionExamPause`). Now:
  - `action.isAttempted === true` is removed.
  - `InProgress`, `Paused`, `Started`, `Pending`, `Draft`, `Expired`, `Failed`, `Abandoned`, `Cancelled`, and `Voided` statuses explicitly return `false`.
  - `design.reviewable === false` explicitly blocks review key disclosure.
  - Only `Submitted` / `Completed` / `Graded` exam status or a non-disqualified `ActionExamSubmit` action qualifies.
- **Ownership Enforcement:** `exam/route.ts` (`live`/`diy`) now rejects (`403`) if `matchRecordOwner(exam, learner) === false` or any `examAction` belongs to another learner, or if `resolveRecordNclexPathway(exam)` mismatches `learner.pathway`.

---

## 6. Submission Integrity Findings

- **Recursive Forged-Field Rejection:** `validateUpsertPayloadIntegrity()` now walks all nested objects and arrays in `body` (depth-bounded) and rejects both camelCase and snake_case authoritative fields (`isCorrect`, `is_correct`, `score`, `scoreWeight`, `score_weight`, `totalScore`, `total_score`, `percentage`, `passed`, `isPassed`, `is_passed`, `correctCount`, `correct_count`, `allowPartialCredit`, `validationRules`, `userId`, `user_id`, `userGuidId`, `user_guid_id`, `learnerId`, `learner_id`, `rawScore`, `scaledScore`, `serverScore`, `gradedBy`, `pointsEarned`, `maxPoints`, `theta`, `abilityEstimate`, `readinessTier`).
- **Empty & Malformed Payloads:** Non-object bodies, missing `submissionType`, mismatched `submissionType ↔ actionGroup`, non-positive/non-integer `examId`/`questionId`, and empty string `answer` payloads are rejected with `400 Bad Request` before reaching the `.NET` backend.
- **Deferred (External `.NET` Dependency):** Server-side replay/idempotency enforcement and verifying that `questionId` belongs to `examId` in the database require live `.NET` state (**UNVERIFIABLE** due to `ETIMEDOUT`).

---

## 7. SATA Server-Side Validation Findings

For `ActionMultipleSelect` and `ActionCaseBasedMultipleSelect`:
- **Empty / Non-Array:** `[]`, `"abc"`, `null`, `{}` → rejected (`400`).
- **Invalid Element Types:** `[null, 102]`, `["", "opt-2"]`, `[0, 1]` → rejected (`400`; every option ID must be a positive integer or non-empty trimmed string).
- **Duplicate Selections:** `[101, 101]` and mixed-type `[101, "101"]` → rejected (`400`).
- **Exact-Count Enforcement:** When `requiredSelectionCount` is supplied, it must be a positive integer (`>= 1`); `0`, `-1`, `1.5`, or `"2"` are rejected (`400`), and fewer or more selections than `requiredSelectionCount` are rejected (`400`). Exact matches pass for both RN and PN fixtures.

---

## 8. Simulated Provider Isolation Findings

- **Root Cause Discovered:** `src/lib/frontend-data/service.ts` previously instantiated `new DevFixtureProvider()` unconditionally at module load (`isSimulated = true` even when `NODE_ENV === "production"`). This caused production routes (`auth/login`, `auth/register`, `nclex-rn`, `nclex-pn`, `SubscriptionItem`, `useCurrentSystemUser`) to see `isSimulated === true`.
- **Remediation Implemented:**
  - Added `ProviderCapabilities` to [provider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/provider.ts) distinguishing `simulatedAssessment`, `liveQuestionDelivery`, `serverAuthoritativeScoring`, `persistentAttemptStorage`, and `authoritativeResultRetrieval`.
  - Created [liveGuardProvider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/liveGuardProvider.ts) (`LiveBackendUnavailableProvider`, `isSimulated = false`, all capabilities `false`) which throws `LiveProviderUnavailableError` rather than falling back to `DEV_QUESTIONS`.
  - Updated [service.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/service.ts) so `isSimulatedModeAllowed()` returns `false` in `NODE_ENV === "production"`, defaults production to `LiveBackendUnavailableProvider`, and rejects `setFrontendDataProvider(devProvider)` in production.
  - Updated [CatWorkspace.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/assessments/CatWorkspace.tsx), [RatWorkspace.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/assessments/RatWorkspace.tsx), and [StandAloneWorkspace.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/assessments/StandAloneWorkspace.tsx) to render an honest `ErrorState` with retry and navigation to live exams (`/dashboards/{pathway}/vista/assessment/exams/distinct/overview`) when the live provider is unavailable, and updated [FrontendExamRunner.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/assessments/FrontendExamRunner.tsx) to label simulated outcomes as `Client-Scored Practice — Not Official NCLEX`.
  - Preserved `DevFixtureProvider` functionality in `development` and `test` environments.

---

## 9. Authentication and Ownership Findings

- Verified via automated tests and live `next start -p 4175` HTTP probes:
  - All 7 assessment BFF routes (`question`, `section`, `exam?fetchtype=live`, `exam?fetchtype=diy`, `result`, `POST exam/diy`, `POST exam/upserts`) return `401` when unauthenticated, before contacting the `.NET` backend.
  - `3xx` redirects (`301`/`302`/`303`/`307`/`308`/`opaqueredirect`) on `verifyLearnerSession` and downstream proxy fetches fail closed with `401`.
  - Cross-account `exam?fetchtype=live` and `result` access is rejected (`403`), and cross-pathway (`NCLEX_PN` ↔ `NCLEX_RN`) access is rejected (`403`).

---

## 10. Dependency Vulnerability Assessment

`npm audit --omit=dev` was executed before and after targeted compatible patching (no `--force`, no major-version upgrades):

| Package | Direct | Before | After | Severity Before → After | Status & Compatibility |
|---|---|---|---|---|---|
| `next` | Yes | `15.5.19` | `15.5.29` | **CRITICAL** → **MODERATE** (via `postcss`) | **Patched** within `15.5.x`; all `<=15.5.28` RCE/DoS/SSRF/cache-poisoning advisories resolved. Remaining `postcss` (`<=8.5.22`) requires Next `16.5.1` (semver major, deferred). |
| `next-auth` | Yes | `4.24.11` | `4.24.15` | **CRITICAL** → **Resolved** | **Patched** within `4.24.x`; homoglyph `@` bypass, `getToken()` crash, and OAuth state/nonce/PKCE advisories resolved. |
| `axios` | Yes | `1.11.0` | `1.22.0` | **HIGH** → **Resolved** | **Patched** within `1.x`; also resolved transitive `follow-redirects` (Moderate) and `form-data` (High). |
| `js-cookie` | Yes | `<=3.0.5` | `<=3.0.5` | **HIGH** | Unpatched (`1120607`); prototype hijack in `assign()` if untrusted attributes passed. |
| `@tiptap/core`, `prosemirror-view`, `markdown-it`, `linkify-it`, `happy-dom`, `nanoid`, `preact`, `sharp`, `source-map-js`, `ws`, `yaml`, `postcss` | Transitive | Vulnerable | Unchanged | **HIGH** / **MODERATE** | Transitive dependencies under TipTap/Recharts/Next/DOMPurify; `postcss`/`sharp` tied to Next 16 major upgrade. Deferred to dedicated dependency-upgrade pass. |

**Audit Summary:** `19` advisories (`2` critical, `14` high, `3` moderate) → **`14` advisories (`0` critical, `12` high, `2` moderate)**.

---

## 11. Files Modified and Implementation Rationale

- **Modified (BFF & Security):**
  - [assessmentIntegrity.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/security/assessmentIntegrity.ts) — Server-authorized Tutor check, hardened Review check, recursive answer-key & section sanitization, recursive forbidden-field detection, strict SATA validation.
  - [exam/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/nexus/strata/assessment/exam/route.ts) — Enforced `requireServerTutorClaim: true`, `matchRecordOwner`, `resolveRecordNclexPathway`, and `stripClientIdentityParams` on `live`/`diy`.
  - [section/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/nexus/strata/assessment/section/route.ts) — Added `stripAnswerKeysFromSectionPayload` and `stripClientIdentityParams` on `GET`.
  - [question/route.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/app/api/nexus/strata/assessment/question/route.ts) — Added `stripClientIdentityParams` on `GET`.
- **Modified / Added (Simulated Provider Isolation):**
  - [provider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/provider.ts) — Added `ProviderCapabilities` contract.
  - [devFixtureProvider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/devFixtureProvider.ts) — Declared simulated capabilities.
  - [liveGuardProvider.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/liveGuardProvider.ts) *(New)* — Production fail-closed guard provider.
  - [service.ts](file:///c:/Users/gitau/Documents/PrepFord-N/src/lib/frontend-data/service.ts) — Blocked `DevFixtureProvider` in `NODE_ENV === "production"`.
  - [CatWorkspace.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/assessments/CatWorkspace.tsx), [RatWorkspace.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/assessments/RatWorkspace.tsx), [StandAloneWorkspace.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/assessments/StandAloneWorkspace.tsx), [FrontendExamRunner.tsx](file:///c:/Users/gitau/Documents/PrepFord-N/src/components/assessments/FrontendExamRunner.tsx) — Honest unavailable `ErrorState` and clear simulated practice labeling.
- **Modified (Dependencies):**
  - [package.json](file:///c:/Users/gitau/Documents/PrepFord-N/package.json), [package-lock.json](file:///c:/Users/gitau/Documents/PrepFord-N/package-lock.json) — Patched `next@15.5.29`, `next-auth@4.24.15`, `axios@1.22.0`.
- **Added (Tests):**
  - [phase-l2-1-security-verification.test.ts](file:///c:/Users/gitau/Documents/PrepFord-N/tests/phase-l2-1-security-verification.test.ts) — 7 focused security regression tests.

---

## 12. API Contract Changes

No breaking changes to legitimate API contracts:
- `GET /api/nexus/strata/assessment/exam?fetchtype=live|diy` ignores client `?dynamicExamMode=tutor` unless the `.NET` session itself specifies `selectedMode: "Tutor"`, and returns `403` on cross-learner or cross-pathway sessions.
- `GET /api/nexus/strata/assessment/section` now strips answer-key fields from returned sections/questions and strips client identity override params.
- `POST /api/nexus/strata/assessment/exam/upserts` now rejects (`400`) nested forged scoring/identity fields, snake_case variants, mixed-type SATA duplicates, invalid SATA option IDs, and non-positive/non-integer `requiredSelectionCount`.

---

## 13. Regression Test Results

| Suite | Command | Result |
|---|---|---|
| Focused Phase L.2.1 & L.2 | `npx tsx --import ./tests/register-server-only.mjs --test tests/phase-l2-1-security-verification.test.ts tests/phase-l2-assessment-integrity.test.ts` | **15/15 Passed** (7/7 L.2.1 + 8/8 L.2) |
| Full Test Suite | `npm test` | **127/127 Passed** (0 failed, 0 skipped) |

---

## 14. Lint, TypeScript, Build, and Audit Results

| Check | Command | Result |
|---|---|---|
| ESLint | `npm run lint` | **Passed** (0 warnings, 0 errors) |
| TypeScript | `npx tsc --noEmit` | **Passed** (`TSC_EXIT=0`) |
| Production Build | `npm run build` | **Passed** (461/461 static pages, Next.js 15.5.29, Middleware 34.6 kB) |
| Production Audit | `npm audit --omit=dev` | **14 advisories** (`0` critical, `12` high, `2` moderate) |
| Production HTTP Auth & Route Check | `next start -p 4175` | **Passed**: all 7 unauthenticated BFF routes returned `401`; RN & PN `/cat` and `/web/.../classic` returned `200` with `X-Frame-Options: DENY` |

---

## 15. Outstanding Vulnerabilities

1. **14 Remaining Non-Critical Production Advisories:** 12 high (`@tiptap/core`, `happy-dom`, `js-cookie`, `linkify-it`, `markdown-it`, `nanoid`, `postcss`, `preact`, `prosemirror-view`, `sharp`, `source-map-js`, `ws`) and 2 moderate (`next` via `postcss`, `yaml`). `postcss`/`sharp` fixes require Next.js 16 major upgrade.
2. **Tutor Mode Per-Question Server Check:** `(livexams)` tutor mode still reads `questionCorrectAnswers` from the initial session payload when the `.NET` backend authorizes `selectedMode: "Tutor"`.

---

## 16. Remaining F-02 Dependencies

**F-02 Status: OPEN** — Live `.NET` question delivery, authoritative `.NET` scoring, attempt persistence/idempotency, and backend subscription enforcement could not be verified because outbound connections to the `.NET` backend time out (`ETIMEDOUT`) in this environment.

---

## 17. Production Readiness Recommendation

**CONDITIONAL PASS — EXTERNAL DEPENDENCIES REMAIN**

All BFF assessment-integrity controls, Tutor/Review authorization boundaries, submission/SATA validations, simulated provider isolation, and critical dependency patches are implemented and independently verified. However, **production release for real NCLEX-RN/PN examinations remains NOT approved** until **F-02** is closed against a reachable hosted `.NET` backend.
