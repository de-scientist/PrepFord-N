# PREPFORD-N — AI, COMMUNITIES & MESSAGE SUPPORT IMPLEMENTATION PLAN

**Document:** `PREPFORD_N_AI_COMMUNITY_SUPPORT_IMPLEMENTATION_PLAN.md`  
**Phase:** A.6 — Implementation Roadmap & Acceptance Criteria  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`

---

## 1. Governing Principle

**ADD. INTEGRATE. ENHANCE. NEVER DEDUCT.**

- Preserve all 138 passing tests, existing routes, auth guards, assessment integrity, and design tokens.
- Never modify `.env.local` or expose `GEMINI_API_KEY` to browser bundles.
- Never fabricate production backend data or claim backend persistence when stored locally.

---

## 2. Sequenced Implementation Phases

### Phase B — PrepFord AI Foundation
- **Server-Side Provider (`src/lib/ai/geminiProvider.ts`):** Native `fetch` to Gemini REST API using `process.env.GEMINI_API_KEY`, request validation, `AbortController` timeout (25s), controlled exponential-backoff retries on transient 429/503/5xx, no secret logging.
- **Domain Types & Conversation Service (`src/lib/ai/types.ts`, `src/lib/ai/conversationService.ts`):** Account- and pathway-scoped conversations, title generation, history management, local persistence with explicit sync-state indicator.
- **Orchestrator (`src/lib/ai/orchestrator.ts`):** `orchestratePrepFordAiMessage()` handling context grounding, prompt-injection-resistant system instructions, and structured action proposals.
- **API Route (`src/app/api/ai/chat/route.ts`):** Server-side endpoint with rate limiting, input validation, pathway isolation, and assessment-integrity enforcement.
- **UI (`src/components/ai/PrepFordAiDrawer.tsx`, `MarkdownRenderer.tsx`):** Reusable slide-over AI companion accessible from `PrepFordWorkspaceNav` and page contexts, sanitized via `isomorphic-dompurify`, with copy, clear, loading, and error states.
- **Commit:** `feat: establish PrepFord AI Gemini foundation`

### Phase C — Page-Aware PrepFord AI
- **Context Builder (`src/lib/ai/contextBuilder.ts`):** `buildGroundedLearningContext()` resolving current route, page type (`dashboard`, `assessment`, `performance`, `study-library`, `flashcards`, `community`, `study-planner`, `qotd`, `care-plan`), active `NCLEX_RN` / `NCLEX_PN` pathway, and safe learner data.
- **Context Isolation & Assessment Integrity:** Enforces `NCLEX_RN` vs `NCLEX_PN` isolation, strips answer keys/rationales during active Assessment Mode or unsubmitted Review Mode, and treats user/community text as untrusted data.
- **Context Provider (`src/components/ai/PrepFordAiContext.tsx`):** Allows any workspace page to register non-sensitive page context into the shared AI companion without page-wide over-fetching.
- **Commit:** `feat: add page-aware PrepFord AI context`

### Phase D — PrepFord AI Actions
- **Action Layer (`src/lib/ai/actionLayer.ts`):** Separates informational responses from structured action proposals (`create_study_plan`, `update_study_plan`, `reschedule_activity`, `generate_flashcards`, `save_flashcards`, `create_reminder`, `navigate_resource`).
- **Study Planner Service (`src/lib/services/learner/studyPlannerService.ts`):** Adapter-backed study plan & reminder service for approved AI actions.
- **Approval Workflow UI:** Preview card in `PrepFordAiDrawer` with explicit **Approve** / **Cancel** buttons, duplicate-execution guard, no auto-execution on reload, and honest execution status reporting.
- **Commit:** `feat: integrate approved PrepFord AI learning actions`

### Phase E — NCLEX-RN & NCLEX-PN Communities
- **Service & Adapter (`src/lib/community/types.ts`, `src/lib/community/service.ts`, `src/lib/community/localAdapter.ts`):** Shared architecture with strict `NCLEX_RN` / `NCLEX_PN` isolation.
- **BFF Route (`src/app/api/community/route.ts`):** Server-side pathway validation, shared **10-interaction allowance** enforcement/accounting (excluding reports and failed requests), and moderation/report handling.
- **UI (`src/components/community/CommunityWorkspace.tsx`):** Shared responsive component rendered at `/dashboards/nclex-rn/vista/community` and `/dashboards/nclex-pn/vista/community` supporting feeds, categories, search, sort, pagination, post creation/edit/delete, threaded replies, voting, pinned/starred posts, reporting, offline queue status, and honest allowance/persistence indicators.
- **Commit:** `feat: implement NCLEX RN and PN communities`

### Phase F — PrepFord Message Support
- **Service & Adapter (`src/lib/support/types.ts`, `src/lib/support/service.ts`, `src/lib/support/castolineAdapter.ts`):** Unified conversation/message model bridging legacy `/api/auth/support/message` (`supportService.ts`) and local/session fallback in dev, with attachment validation (type/size).
- **Shared UI (`src/components/support/SupportMessagingView.tsx`, `FloatingSupportWidget.tsx`, `IssueSuggestions.tsx`):**
  - Floating support button + responsive panel in dashboard layouts.
  - Full inbox at `/dashboards/{pathway}/vista/support` (preserving/enhancing `SupportFeedbackWorkspace` capabilities).
  - Clickable issue suggestions that append editable text without overwriting drafts, duplicating, or auto-sending.
- **Commit:** `feat: implement PrepFord message support and inbox`

### Phase I & J — Testing, Verification, Reports & Git Sync
- Add comprehensive unit tests for AI foundation, page context, action approval, RN/PN communities (including 10-interaction allowance & isolation), and Message Support.
- Run `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and `git diff --check`.
- Generate phase implementation, verification, backend readiness, and Git synchronization reports.
- Push compatible commits to `origin` and `upstream`.
