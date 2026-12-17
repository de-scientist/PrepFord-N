# PREPFORD-N — AI, COMMUNITIES & MESSAGE SUPPORT BASELINE AUDIT

**Document:** `PREPFORD_N_AI_COMMUNITY_SUPPORT_BASELINE_AUDIT.md`  
**Phase:** A — Comprehensive Baseline and Architectural Audit (Read-Only)  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Branch:** `main`  
**HEAD:** `e93e486d1a3c4b64155f3715dcc4e2bfaf131503`

---

## 1. Repository & Git Baseline

| Item | Observed State |
| :--- | :--- |
| Current Branch | `main` |
| HEAD Commit | `e93e486d1a3c4b64155f3715dcc4e2bfaf131503` (`docs: add Phase L Git feature commit and synchronization report`) |
| Working Tree | Clean (`git status --short` returned no modifications or untracked files) |
| Remote `origin` | `https://github.com/de-scientist/PrepFord-N.git` |
| Remote `upstream` | `https://github.com/rhenisstate-stack/PrepFord.git` |
| Baseline Unit Tests | `npm test` — **138 passed, 0 failed, 0 skipped** (21.9s) |
| Baseline TypeScript | `npx tsc --noEmit` — **Passed (exit code 0)** |
| Environment Config | `.env.local` present; `GEMINI_API_KEY` key is configured (value never inspected or logged) |

---

## 2. Existing Application Architecture

### 2.1 Framework & Dependencies
- **Framework:** Next.js `^15.5.29` (App Router), React `^18.3.1`, TypeScript `^5`, Tailwind CSS `^4`.
- **Sanitization:** `isomorphic-dompurify` (`~2.25.0`) is already installed and available for safe HTML/Markdown rendering.
- **Icons & UI:** `lucide-react` (`^0.525.0`), `framer-motion` (`^12.39.0`), `recharts` (`^3.10.1`).
- **Design System (`src/app/globals.css` & `src/lib/brand.ts`):**
  - Core brand tokens: `--navy: #142B4A`, `--teal: #0F766E`, `--teal-dark: #115E59`, `--gold: #D4A72C`, `--background: #F8FAFC` (light) / `#0B1220` (dark).
  - Prompt-specified PrepFord palette (`#0A6265`, `#193B42`, `#F1F6F4`, `#F5EDE2`, `#D6E9E3`, `#C58B43`) aligns with the teal/navy/warm-neutral aesthetic and can be integrated harmoniously without breaking existing PREform tokens.

### 2.2 Authentication, Session & Pathway Isolation
- **Server-side Session Verification (`src/lib/auth/learnerAuthorization.ts`):**
  - `verifyLearnerSession(req)` validates `x-casto-line` and `x-casto-badge` against `/api/castoline/auth/system/user` with `redirect: "manual"`, failing closed on 3xx/401/403/HTML/malformed JSON.
  - `validateNclexPathwayParam()`, `matchRecordOwner()`, and `resolveRecordNclexPathway()` enforce strict `NCLEX_RN` vs `NCLEX_PN` isolation.
- **Program Identity (`src/lib/config/nclexProgramIdentity.ts`):**
  - Canonical configs `NCLEX_RN_CONFIG` (id `8`, slug `nclex-rn`) and `NCLEX_PN_CONFIG` (id `7`, slug `nclex-pn`).
- **Assessment Integrity (`src/lib/security/assessmentIntegrity.ts`):**
  - Strips answer keys, rationales, and scoring metadata in Assessment Mode and unsubmitted Review Mode; rejects client-forged scoring/identity fields (`FORBIDDEN_CLIENT_UPSERT_FIELDS`).

### 2.3 Frontend Data Abstraction (`src/lib/frontend-data/`)
- `FrontendDataProvider` (`provider.ts`) decouples UI components from backend transport.
- `DevFixtureProvider` (`devFixtureProvider.ts`) operates in non-production environments (`NODE_ENV !== "production"`).
- `LiveBackendUnavailableProvider` (`liveGuardProvider.ts`) enforces fail-closed behavior in production (`isSimulatedModeAllowed()` returns `false` when `NODE_ENV === "production"`).

### 2.4 Learner Dashboards (`src/app/dashboards/nclex-rn/` & `nclex-pn/`)
- Both pathways share `PrepFordWorkspaceNav` (`src/components/dashboards/learner/PrepFordWorkspaceNav.tsx`) and shared workspace components:
  - Dashboard Hub (`FrontendDashboardHub.tsx`, `LearnerDashboardView.tsx`)
  - Assessments: CAT, RAT, StandAlone (`vista/assessment/{cat,rat,standalone}`)
  - Client Needs (`ClientNeedsWorkspace.tsx`)
  - Performance (`PerformanceIntelligenceWorkspace.tsx`)
  - Study Library (`StudyHubView.tsx`), Flashcards (`FlashcardsView.tsx`, `FlashcardsWorkspace.tsx`), Notes, Bookmarks, Videos
  - Subscriptions (`vista/subscriptions`), Profile (`vista/profile`), Support (`vista/support`)

---

## 3. Feature-by-Feature Audit Findings

### 3.1 PrepFord AI (Phase B–D)
- **Observed in Repo:** **None.** Zero matches for `GEMINI_API_KEY`, `@google/genai`, `ai-action-layer`, `orchestrateQuizNurseAiMessage`, `buildGroundedLearningContext`, or AI chat components/routes in `src/`.
- **Reusable Assets:**
  - `GEMINI_API_KEY` is configured in `.env.local`.
  - `verifyLearnerSession` and `validateNclexPathwayParam` for server-side auth & pathway isolation.
  - `assessmentIntegrity.ts` rules for answer-key protection.
  - `isomorphic-dompurify` for safe response rendering.
  - `FrontendDataProvider` / `FlashcardsView` / `PerformanceIntelligenceWorkspace` / `StudyHubView` for grounded learning context.
- **Missing Functionality:**
  - Server-side Gemini provider (using native `fetch` to Gemini REST API with timeout, retry, rate-limit handling, and zero client exposure).
  - AI orchestration layer, `buildGroundedLearningContext` equivalent, `ai-action-layer` with explicit user approval workflow, account-scoped conversation service, and reusable page-aware AI drawer/panel integrated into `PrepFordWorkspaceNav` / dashboard layouts.
  - Study Planner and Care Plan modules do not currently exist as standalone routes; AI actions should integrate with existing supported actions (Flashcards, Study Notes, Bookmarks, Navigation) and provide a modular Study Planner service/store where applicable without inventing fake backend persistence.

### 3.2 NCLEX-RN & NCLEX-PN Communities (Phase E)
- **Observed in Repo:** **None.** No community routes (`/dashboards/nclex-rn/vista/community`, `/dashboards/nclex-pn/vista/community`), no community components, no community BFF routes, and no .NET community endpoints exist.
- **Reusable Assets:**
  - `PrepFordWorkspaceNav` for adding the Community link per pathway.
  - `verifyLearnerSession`, `resolveNclexPathway`, and `FrontendDataProvider` adapter pattern.
- **Missing Functionality:**
  - Shared `PrepFordCommunityService` + adapter architecture with strict `NCLEX_RN` vs `NCLEX_PN` isolation.
  - Community UI: feed, category groups, post creation/editing/deletion, threaded replies, upvotes/downvotes, search, filtering, sorting, pagination, pinned/starred discussions, reporting, and moderation hooks.
  - Shared **10-interaction free allowance** across RN and PN (excluding reports, failed requests, and duplicate submissions), with honest distinction between frontend enforcement/presentation and missing backend authoritative enforcement.
  - Safe offline queue with explicit sync status disclosure.

### 3.3 PrepFord Message Support (Phase F)
- **Observed in Repo:** **Partial / Fragmented.**
  - **Legacy Heed BFF & Service:** `src/app/api/auth/support/message/route.ts` forwards to `/api/castoline/strata/support/message/{store,update,delete,list/*}`. `src/lib/services/auth/supportService.ts` defines `SupportMessageItem`, `SupportMessagePage`, `ClientReadStatus`, and `submitSupportIssue()`.
  - **Legacy Heed UI:** `src/app/(web)/pages/heed/relative/page.tsx` (inbox), `src/app/(web)/pages/heed/current/page.tsx` (message detail), `HeedReplyBox.tsx`, `HeedMessageBell.tsx`. Note: `heed/current/page.tsx` explicitly comments: *"The backend has no threading yet, so they live here for the session."*
  - **Dashboard Support UI:** `src/components/account/SupportFeedbackWorkspace.tsx` (rendered at `/dashboards/{pathway}/vista/support`) is a simple dev-simulated ticket form without a full inbox or floating panel.
  - **Web Partials:** `Tawkto.tsx` and `Whastapp.tsx` in `src/app/(web)/includes/partials/` are third-party widgets.
- **Missing Functionality:**
  - Unified `PrepFordSupportService` + adapter wrapping `/api/auth/support/message` (when live backend is available) and local/session fallback in dev mode, while failing closed in production when backend is unavailable.
  - Consistent **Floating Support Button & Panel** (accessible across learner dashboards) and **Full Support Inbox** (upgrading `/dashboards/{pathway}/vista/support` and/or sharing the same components and models).
  - Clickable **Issue Suggestions** that append editable text to the composer without overwriting drafts, duplicating text, or auto-sending.
  - Chronological message threads, attachment validation (type/size), sending/failed/retry states, and honest receipt status (no fabricated delivered/read receipts).

---

## 4. Security & Regression Risks

1. **Credential Exposure:** `GEMINI_API_KEY` must never be referenced in client components, `next.config.ts` `env`, or logs.
2. **Assessment Integrity:** PrepFord AI on assessment pages must never leak answer keys or rationales during Assessment Mode or unsubmitted Review Mode, and must never accept client-supplied override flags.
3. **Pathway Leakage:** RN and PN AI context, flashcards, and Communities must enforce server-side pathway isolation.
4. **Production Fail-Closed Policy:** Production (`NODE_ENV === "production"`) must never fall back to `DevFixtureProvider` or fabricated community/support data.
5. **Existing Regression Suite:** All 138 existing unit tests and `tsc --noEmit` must remain green throughout implementation.
