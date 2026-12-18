# PREPFORD-N — PHASE M QUIZNURSE RESOURCE ACCESS PARITY AUDIT

**Date:** 2026-12-18  
**Reference Repository:** `C:\Users\gitau\Documents\Nurvia-Prep` (QuizNurse, `https://www.quiznurse.com`)  
**Target Repository:** `C:\Users\gitau\Documents\PrepFord-N` (PrepFord NCLEX, `https://www.prepford.com`)  

---

## 1. Verified QuizNurse Access Rules

Inspected directly in `C:\Users\gitau\Documents\Nurvia-Prep`:

1. **Three-Step Access Guard (`src/components/common/dashboards/modals/useExamAccessGuard.tsx`):**
   - **Step 1 — Authentication:** Requires an authenticated user (`useCurrentSystemUser()`). Unauthenticated users see the login prompt (`step: 1`).
   - **Step 2 — Email Verification:** Requires `emailVerified` / `isEmailVerified` / `emailVerifiedAt`. Unverified users see the email verification prompt (`step: 2`).
   - **Step 3 — Pathway Subscription Entitlement:**
     - Resources/exams with `accessType === "Free"` (or public) do not require a paid subscription.
     - Resources/exams with `accessType !== "Free"` require an active, paid subscription (`subscriptionStatus === "Active"`, `subscriptionHasPaid` in `["Paid", "Yes"]`, `validFrom <= now <= validUntil`) on a `strata_programs` package matching the current pathway (`NCLEX_RN` or `NCLEX_PN`).
     - If the user has an active subscription on another pathway, the modal surfaces that pathway and offers a link to switch or subscribe to the current pathway.
     - If the user has no active subscription, the modal blocks launch and directs to `/dashboards/${slug}/vista/subscriptions/items`.

2. **Question-Level & Exam Delivery Access Rules (`src/app/web/(livexams)/*/vista/exam/(layout)/*/page.tsx`):**
   - `resolveSubscriptionAccess(packages, exam)` checks `terminalClusterTableName` + `terminalClusterGuidId` against the exam's `programGuidId` / `courseGuidId` / `subjectGuidId` / `unitGuidId` / `lessonGuidId` / `topicGuidId` / `conceptGuidId` / `factGuidId`.
   - `applyAccessGroupRestriction(flat, accessGroup, accessValue)`:
     - `Unlimited` / `Duration` / unset: all questions available (`Duration` enforces time limit).
     - `Amount`: `flat.slice(0, Math.max(0, accessValue ?? flat.length))`.
     - `Percentage`: `flat.slice(0, Math.ceil((flat.length * pct) / 100))`.
   - `targetQuestions`: optional JSON `{ ids: number[] }` restricting delivered questions.

3. **Backend Authorization:**
   - All `/api/nexus/strata/assessment/**` BFF routes enforce `verifyLearnerSession(req)` (fail-closed 401/403) and `stripAnswerKeysFromPayload` in exam mode.
   - `/api/nexus/dominion/subscription/package` scopes `userSubscriptions` to the authenticated learner.

---

## 2. Existing PrepFord Behavior & Identified Gaps

| Area | QuizNurse Reference | Existing PrepFord-N State | Gap / Action Required |
|---|---|---|---|
| `useExamAccessGuard.tsx` | 3-step guard (login → verify → pathway subscription) | Present in `src/components/common/dashboards/modals/useExamAccessGuard.tsx` | Preserved; wire into `exams/absolute/{overview,outline}` and study/assessment workspaces |
| `exams/distinct/overview` | Calls `guard(row.accessType !== "Free", ...)` | Present in RN & PN `distinct/overview` | Preserved |
| `exams/absolute/{overview,outline}` | Pathway-scoped navigation | Broken `VISTA_STRATA_PANEL = "exams"` → 404 `/dashboards/exams/...`, no `useExamAccessGuard` | Fix route to `/web/${pathwaySlug}/vista/exam/generic?mode=Practice&identifier=...` and enforce `useExamAccessGuard` |
| `StudyLibraryWorkspace`, `VideosWorkspace`, `FlashcardsWorkspace`, `CatWorkspace`, `RatWorkspace`, `StandAloneWorkspace` | Backend-driven + subscription-gated | Uses `getFrontendDataService()` (`LiveBackendUnavailableProvider` in prod, `DevFixtureProvider` in dev) | Replace with real `LiveBackendProvider` + pathway subscription entitlement check; lock non-free resources for unsubscribed learners with upgrade CTA |
| Exam delivery (`generic/page.tsx`) | `resolveSubscriptionAccess` + `applyAccessGroupRestriction` | Present in RN & PN `generic/page.tsx` | Preserved |

---

## 3. Non-Negotiable Parity Rules Enforced

- No invented free-resource allowances or artificial tiers.
- No QuizNurse branding leaked into PrepFord (all modals, badges, and routes use PrepFord NCLEX identity).
- Pathway isolation (`NCLEX_RN` vs `NCLEX_PN`) strictly preserved.
- Backend remains authoritative for authentication, entitlements, and question delivery; frontend hiding is never relied upon alone.
