# PREPFORD-N — PHASE K: FRONTEND BASELINE AUDIT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Canonical Backend:** `https://explicitbackend.com` (ASP.NET Core / Castoline via Next.js BFF)
- **Audit Date (UTC):** `2026-12-02`
- **Scope:** Complete frontend route, component, BFF, and integration inventory prior to Phase K modifications.

---

## 1. Executive Baseline Summary

PrepFord-N is a Next.js 15 App Router + TypeScript + Tailwind CSS v4 frontend backed by 60 Next.js BFF route handlers (`src/app/api/**/route.ts`) that proxy requests to the hosted ASP.NET Core (Castoline) backend. Prior Phases C–J hardened BFF transport, session/cookie security, NCLEX-RN/PN route & data isolation, and read-endpoint authorization, with 74 passing automated tests.

However, the Phase K baseline audit identified concrete frontend, configuration, and learner-UX gaps:

1. **Local Environment Transport Drift:** `.env.local` still had `SKEW_LINE_DOTNET_BASE_URL` pointing to the legacy HTTP IP (`http://108.61.9.189:8008`) instead of `https://explicitbackend.com`.
2. **Authentication Layout & UX Gaps:**
   - `src/app/(web)/layout.tsx` wraps `/auth/login` and `/auth/register` with the standard `<Navbar />` and `<Footer />` instead of a full-page distraction-free layout.
   - `/auth/register` uses `window.alert()` for validation, lacks two-word full-name validation, has a `required={showPinFields}` bug on password fields, references a broken `/pages/terms` link (should be `/pages/terms-of-service`), and logs the raw registration payload in `src/lib/services/auth/registerService.ts`.
   - `/auth/login` ignores post-login `next`/`returnUrl` parameters, redirects already-authenticated users to `/dashboards` (no root page), and lacks ECG/sinus heartbeat skeleton loading.
   - `src/lib/auth-context.tsx` hardcodes `pathway: "rn"`, `role: "learner"`, and omits `logout`/`refreshSession`.
3. **API Error Normalization:** `src/lib/api/api/api.ts` throws plain `Error` objects without HTTP status classification, timeout handling (`AbortController`), retryability metadata, or stack-trace sanitization.
4. **Dark-Mode & Programme Discovery Polish:**
   - `src/app/dashboards/nclex-rn/layout.tsx` and `nclex-pn/layout.tsx` apply `dark:bg-blue-100 dark:text-white` on `<main>`, reducing contrast in dark mode.
   - `src/app/(web)/pages/entrance/page.tsx` and `src/app/(web)/pages/notes/page.tsx` lack dedicated `NCLEX_RN` and `NCLEX_PN` presentation entries (falling back to generic slate icons).
5. **Exam Builder & Learner Workflows:** Need verification and alignment of default 50-question DIY exam count, SATA exact selection-count validation, and responsive QA across 1440px–360px viewports.

---

## 2. Feature Classification Matrix

| # | Frontend Feature / Area | Primary Files | Classification | Notes & Dependencies |
|---|---|---|---|---|
| 1 | **Root & Public Layouts** | `src/app/layout.tsx`, `src/app/(web)/layout.tsx`, `src/middleware.ts` | **PARTIALLY IMPLEMENTED** | Middleware enforces NCLEX-only boundary and session cookie; `(web)/layout.tsx` needs auth full-page chrome suppression. |
| 2 | **Homepage & Public Discovery** | `src/app/(web)/page.tsx`, `src/app/(web)/pages/home/home.tsx`, `src/components/home/*` | **COMPLETE** | Hero video, RN/PN pathway cards, course finder, question showcase, study guide preview, testimonials, CTA. |
| 3 | **RN & PN Programme Landing Pages** | `src/app/(web)/nclex-rn/*`, `src/app/(web)/nclex-pn/*`, `src/app/(web)/pages/exams/nclex-{rn,pn}/page.tsx` | **COMPLETE** | Distinct RN & PN landing pages, interactive clinical sample questions, backend-driven `BackendLearningCatalogue` and `SubscriptionItem`. |
| 4 | **Programme Entrance & Notes Discovery** | `src/app/(web)/pages/entrance/page.tsx`, `src/app/(web)/pages/notes/page.tsx` | **PARTIALLY IMPLEMENTED** | Filtered to RN/PN via BFF, but missing dedicated `NCLEX_RN`/`NCLEX_PN` visual presentation & ECG loading states. |
| 5 | **Authentication Pages (Login / Register)** | `src/app/(web)/auth/login/page.tsx`, `src/app/(web)/auth/register/page.tsx`, `src/app/dashboards/nclex-{rn,pn}/auth/*` | **PARTIALLY IMPLEMENTED** | Connected to `/api/auth/login` & `/api/auth/register` (`-> /api/castoline/auth/*`), but lacks full-page 2-column layout, 2-word name validation, return URL handling, and ECG skeleton loading; `registerService.ts` logs raw payload. |
| 6 | **Session, Recovery & Verification** | `src/app/api/auth/session/route.ts`, `src/app/(web)/auth/recovery/*`, `src/app/(web)/auth/validate/*`, `src/lib/auth-context.tsx` | **PARTIALLY IMPLEMENTED** | BFF session check is fail-closed (`3xx -> logged_in: false`); `auth-context.tsx` needs real pathway/role derivation and `logout`/`refreshSession`. |
| 7 | **Learner Dashboard (RN & PN)** | `src/components/dashboards/learner/LearnerDashboardView.tsx`, `TrendChart.tsx`, `ClientNeedsBreakdown.tsx` | **COMPLETE** | Real backend data for programs, courses, exams, results, and subscriptions; distinguishes unassessed (`—`) from `0%`; full RN/PN parity. |
| 8 | **Examination Interface (Live + DIY)** | `src/app/dashboards/shared/modal/diyExamCreation.tsx`, `src/app/web/(livexams)/nclex-{rn,pn}/vista/exam/(layout)/*/page.tsx` | **PARTIALLY IMPLEMENTED** | Live exam engine supports Assessment/Tutor modes, timer, flagging, SATA, and backend submission; DIY modal needs default 50-question verification and exact count validation. |
| 9 | **Study Hub & Document Viewer** | `src/components/dashboards/learner/StudyHubView.tsx`, `DocumentViewerModal.tsx` | **COMPLETE** | Combines 7-domain clinical study guides with protected `/api/nexus/strata/content/document` and focus-managed viewer modal. |
| 10 | **Flashcards & SM-2 Spaced Repetition** | `src/components/dashboards/learner/FlashcardsView.tsx`, `src/lib/learner/sm2Scheduler.ts`, `src/app/api/learner/flashcards/route.ts` | **COMPLETE (SESSION-ONLY)** | Full SM-2 scheduling, answer-reveal gate, pathway-scoped decks, and honest HTTP 501 persistence disclosure. |
| 11 | **Subscriptions & Entitlements** | `src/app/(web)/pages/subscriptions/page.tsx`, `SubscriptionItem.tsx`, `src/app/dashboards/nclex-{rn,pn}/vista/subscriptions/*` | **COMPLETE** | Public plan catalogue separated from protected learner packages (`401`/`402`/`403` enforced at BFF); 11-point disclosure preserved. |
| 12 | **Profile & Account Settings** | `src/app/dashboards/nclex-{rn,pn}/auth/account/*`, `src/app/api/users/user/route.ts` | **COMPLETE** | Profile view/edit, password/2FA/email/phone verification, and account destroy gated by verified learner session. |
| 13 | **Admin Interfaces & Controls** | `src/app/api/system/*`, `src/app/api/users/*`, `src/app/api/nexus/strata/institution/*`, `src/app/dashboards/nclex-{rn,pn}/vista/*` | **PARTIALLY IMPLEMENTED** | BFF mutation routes enforce `verifyCatalogueMutationAuthorization()`; CAT adaptive engine honestly marked Backend Pending. |
| 14 | **Shared API Client & Error Handling** | `src/lib/api/api/api.ts`, `src/lib/config/backendTransport.ts` | **PARTIALLY IMPLEMENTED** | Transport security is complete; `apiFetch` needs `ApiError`, status mapping, timeout handling, and zero body logging. |

---

## 3. Reusable Components Preserved

- `src/components/dashboards/learner/LearnerDashboardView.tsx`
- `src/components/dashboards/learner/TrendChart.tsx`
- `src/components/dashboards/learner/ClientNeedsBreakdown.tsx`
- `src/components/dashboards/learner/StudyHubView.tsx`
- `src/components/dashboards/learner/DocumentViewerModal.tsx`
- `src/components/dashboards/learner/FlashcardsView.tsx`
- `src/components/catalogue/BackendLearningCatalogue.tsx`
- `src/app/(web)/pages/subscription/item/SubscriptionItem.tsx`
- `src/app/dashboards/shared/modal/diyExamCreation.tsx`
- `src/components/ui/{badge,button,card,dialog}.tsx`

---

## 4. Phase K Implementation Priorities

1. **Priority 1 (Milestone 1):** Update local `SKEW_LINE_DOTNET_BASE_URL` to `https://explicitbackend.com`, verify live HTTPS connectivity, and upgrade `apiFetch` with structured `ApiError` and timeout/error normalization.
2. **Priority 2 (Milestone 2):** Deliver full-page two-column Login & Register experience with PrepFord branding, ECG/sinus heartbeat skeleton loading, 2-word full-name validation, sanitized `registerService`, return-URL navigation, and enhanced `AuthProvider`.
3. **Priority 3 (Milestone 3):** Fix dashboard dark-mode contrast, enhance `/pages/entrance` & `/pages/notes` RN/PN discovery, and polish learner dashboard states.
4. **Priority 4 (Milestone 4):** Verify/enhance DIY 50-question default & exact-count validation, SATA exact selection-count validation, Flashcards, and Study Hub.
5. **Priority 5 (Milestone 5 & 6):** Verify Subscription/Entitlement and Admin permission boundaries, run live browser QA at 1440/1280/768/390/360px, add Phase K automated tests, and verify production build (`npm run build`).
