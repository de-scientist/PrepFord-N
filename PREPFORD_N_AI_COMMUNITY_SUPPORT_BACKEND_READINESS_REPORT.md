# PREPFORD-N — AI, COMMUNITIES & MESSAGE SUPPORT BACKEND READINESS REPORT

**Phase:** G & J — Backend Adapter & Migration Readiness  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`

---

## 1. Explicit Backend Status

| Capability | Current Backend Status | Adapter / Service Boundary | Migration Effort for Dedicated PrepFord Backend |
| :--- | :--- | :--- | :--- |
| **PrepFord AI (Gemini)** | **Operational (Server-Side)** via `GEMINI_API_KEY` | `PrepFordAiProvider` (`src/lib/ai/geminiProvider.ts`) | Ready; optional future backend proxy/conversation sync can implement `PrepFordAiProvider` / conversation adapter. |
| **AI Conversation & Study Plan Persistence** | **Missing in `.NET`** (`local-session` storage) | `conversationService.ts`, `studyPlannerService.ts` | Add HTTP adapter methods; UI unchanged. |
| **Flashcard Persistence** | **Missing in `.NET`** (`501` / `persistenceSupported: false`) | `/api/learner/flashcards`, `FrontendDataProvider` | Connect `.NET` or PrepFord endpoint when available. |
| **NCLEX-RN / PN Communities** | **Missing in `.NET`** (`501` on `/api/community` POST) | `src/lib/community/service.ts` | Implement PrepFord HTTP community adapter & authoritative 10-interaction counter; UI unchanged. |
| **Message Support** | **Partially Verified** (`/api/auth/support/message` exists; `127.0.0.1:8000` `ECONNREFUSED`) | `src/lib/support/service.ts` + `supportService.ts` | Swap local fallback for PrepFord threaded support adapter; UI unchanged. |

## 2. Production Safety Guarantees
- `GEMINI_API_KEY` is strictly server-side (`import "server-only"`).
- `LiveBackendUnavailableProvider` remains fail-closed in `NODE_ENV === "production"`.
- Community and AI API routes enforce `verifyLearnerSession()` and `403` cross-pathway rejection in production.
- No fabricated backend endpoints, learner data, or delivery receipts are emitted.
