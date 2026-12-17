# PREPFORD-N — AI FOUNDATION IMPLEMENTATION REPORT

**Phase:** B — PrepFord AI Foundation  
**Status:** Implemented & Unit-Tested (Server-side Gemini REST integration)

## 1. Summary of Changes
- **Server-Side Gemini Provider (`src/lib/ai/geminiProvider.ts`):**
  - Uses `import "server-only"` and reads `process.env.GEMINI_API_KEY` strictly on the server (never exposed to client bundles or logged).
  - Implements request validation, `AbortController` timeout (25s), controlled exponential-backoff retries on transient `429` / `5xx` responses, and structured `AiProviderError` codes (`CONFIG_MISSING`, `BAD_REQUEST`, `RATE_LIMITED`, `TIMEOUT`, `UNAVAILABLE`, `UPSTREAM_ERROR`).
- **Orchestrator (`src/lib/ai/orchestrator.ts`):**
  - `orchestratePrepFordAiMessage()` builds pathway-specific system instructions (`NCLEX_RN` vs `NCLEX_PN`), frames untrusted user/community/care-plan data to resist prompt injection, and parses optional `prepford-action` proposals.
- **Account-Scoped Conversation Service (`src/lib/ai/conversationService.ts`):**
  - Keyed by `${accountId}:${pathway}` in local storage (`persistenceMode: "local-session"`) so conversations never leak across accounts or pathways.
- **API Route (`src/app/api/ai/chat/route.ts`):**
  - Sliding-window rate limiting (20 req/min), payload validation, `verifyLearnerSession` + `403` cross-pathway enforcement in production and authenticated sessions.
- **UI (`src/components/ai/PrepFordAiDrawer.tsx`, `src/components/ai/MarkdownRenderer.tsx`, `src/components/ai/PrepFordAiContext.tsx`):**
  - Safe Markdown rendering sanitized with `isomorphic-dompurify`, copy response, conversation history/new/clear controls, loading/error states, and PrepFord palette integration (`#0A6265`, `#193B42`, `#F1F6F4`, `#F5EDE2`, `#D6E9E3`, `#C58B43`).
  - Integrated into `PrepFordWorkspaceNav.tsx`, `src/app/dashboards/nclex-rn/layout.tsx`, and `src/app/dashboards/nclex-pn/layout.tsx`.

## 2. Classification
- **Implemented:** Server-side Gemini provider, BFF `/api/ai/chat`, conversation service, Markdown renderer, drawer UI.
- **Tested:** Unit tests `AI-01`, `AI-02`, `AI-06`, `AI-07` in `tests/phase-ai-community-support.test.ts`.
- **Backend-Dependent:** Cross-device backend conversation persistence (stored locally per account/pathway until dedicated PrepFord backend is available).
