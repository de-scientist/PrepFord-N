# PREPFORD-N — MESSAGE SUPPORT IMPLEMENTATION REPORT

**Phase:** F — PrepFord Message Support  
**Status:** Implemented & Unit-Tested

## 1. Summary of Changes
- **Unified Service & Types (`src/lib/support/types.ts`, `src/lib/support/service.ts`):**
  - Shared `SupportConversation`, `SupportChatMessage`, and `SupportAttachment` models.
  - Integrates with `/api/auth/support/message` (`supportService.ts` / `SupportMessageItem` via `mapBackendSupportItem()`) when live backend is reachable, and falls back to account-scoped local session persistence in dev mode with honest status labels (`"Sent"` vs `"Saved locally"` vs `"Failed"`).
  - Attachment validation (`validateSupportAttachment`: PNG/JPEG/WEBP/PDF/TXT, max 5 MB).
- **Issue Suggestions (`src/components/support/IssueSuggestions.tsx`):**
  - Clickable issue suggestions using `appendIssueSuggestion()` to append editable text without overwriting existing drafts, duplicating text, or auto-sending.
- **Unified UI (`src/components/support/SupportMessagingView.tsx`, `src/components/support/FloatingSupportWidget.tsx`, `src/components/account/SupportFeedbackWorkspace.tsx`):**
  - Floating support button & panel mounted in both `nclex-rn/layout.tsx` and `nclex-pn/layout.tsx`.
  - Full Support Inbox integrated into `/dashboards/{pathway}/vista/support` with conversation list, search, status filter, pagination, draft preservation, attachments, and retry on failure.

## 2. Classification
- **Implemented & Tested:** `SUP-01` and `SUP-02` verify draft-safe issue suggestions, attachment validation, and legacy DTO mapping.
- **Backend-Dependent:** Live `.NET` support persistence (`127.0.0.1:8000` returned `ECONNREFUSED`) and native reply threading/attachments await backend support.
