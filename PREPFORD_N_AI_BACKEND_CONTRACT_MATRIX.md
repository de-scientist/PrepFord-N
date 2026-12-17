# PREPFORD-N — AI, COMMUNITIES & MESSAGE SUPPORT BACKEND CONTRACT MATRIX

**Document:** `PREPFORD_N_AI_BACKEND_CONTRACT_MATRIX.md`  
**Phase:** A.5 — Backend Contract Audit  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N` (`main`, HEAD `e93e486`)

---

## 1. Backend Reachability & Transport Findings

| Check | Target / Source | Observed Result | Status |
| :--- | :--- | :--- | :--- |
| Active Backend Selector | `.env.local` (`SKEW_LINE_ACTIVE_BACKEND`) | `dotnet` | Configured |
| Local Loopback Probe | `127.0.0.1:8000` | `ECONNREFUSED` | **UNAVAILABLE** |
| URL Splitter (`getBackendBaseUrl`) | `src/lib/api/api/api.ts` | `dotnet` branch does not `.split(",")` comma-joined `SKEW_LINE_DOTNET_BASE_URL` | **PARTIALLY VERIFIED** (Defect preserved from Phase L.3; will be handled safely or documented) |
| Production HTTPS Policy | `src/lib/config/backendTransport.ts` | Rejects `http://` in `NODE_ENV=production` | **VERIFIED** |

---

## 2. Capability Contract Classification Matrix

Classification legend:
- **VERIFIED** — endpoint and request/response contract successfully established.
- **PARTIALLY VERIFIED** — endpoint/BFF exists but live backend is unreachable or behavior is incomplete.
- **UNAVAILABLE** — endpoint cannot currently be reached.
- **MISSING** — no suitable endpoint or contract exists.
- **FRONTEND-ONLY** — functionality can safely be implemented without backend support (or with Next.js server-side BFF + Gemini).

| Capability | BFF / Service | Backend Endpoint | Classification | Notes & Migration Dependency |
| :--- | :--- | :--- | :--- | :--- |
| **Session Verification** | `verifyLearnerSession` (`src/lib/auth/learnerAuthorization.ts`) | `GET /api/castoline/auth/system/user` | **PARTIALLY VERIFIED** | BFF logic verified in mocked tests; live `.NET` (`127.0.0.1:8000`) returned `ECONNREFUSED`. |
| **PrepFord AI Generation (Gemini)** | New `/api/ai/chat` (Next.js server-side) | `https://generativelanguage.googleapis.com/v1beta/models/...:generateContent` | **VERIFIED (Server-Side Direct)** | Uses `GEMINI_API_KEY` from `.env.local` strictly server-side; isolated behind `PrepFordAiProvider`. |
| **AI Conversation Persistence** | New `PrepFordAiService` | None in `.NET` | **MISSING (Backend)** / **FRONTEND-ONLY (Local Account-Scoped)** | Stored locally per account/pathway in dev/local storage with explicit disclosure; ready for future PrepFord backend adapter. |
| **AI Context Grounding (Assessments, Performance, Study)** | `buildGroundedLearningContext` | Uses existing BFF / `FrontendDataProvider` | **PARTIALLY VERIFIED** | Grounded in available verified/session data; enforces `assessmentIntegrity.ts` answer-key stripping. |
| **AI Action: Flashcards (Create/Review)** | `/api/learner/flashcards` & `FrontendDataProvider` | `POST /api/castoline/strata/study/flashcards/review` (missing) | **PARTIALLY VERIFIED** | Curated decks & SM-2 math verified; `persistenceSupported: false` explicitly declared. |
| **AI Action: Study Plan / Reminders / Notes** | `PrepFordStudyPlannerService` / `FrontendDataProvider` | None in `.NET` | **MISSING (Backend)** / **FRONTEND-ONLY (Local/Adapter)** | Explicit approval workflow implemented; local persistence clearly labeled until PrepFord backend is ready. |
| **NCLEX-RN / PN Communities (Posts, Replies, Votes, Reports)** | New `PrepFordCommunityService` + BFF `/api/community/*` | None in `.NET` | **MISSING (Backend)** | No `.NET` community endpoints exist. Implemented with adapter pattern, server-side pathway/auth validation, and honest persistence state disclosure. |
| **Shared 10-Interaction Community Allowance** | `PrepFordCommunityService` + `/api/community/allowance` | None in `.NET` | **MISSING (Backend)** | Tracked via adapter with clear distinction between client/session tracking and authoritative backend enforcement. |
| **Message Support — Send & List** | `/api/auth/support/message` (`supportService.ts`) | `/api/castoline/strata/support/message/{store,update,delete,list/*}` | **PARTIALLY VERIFIED** | BFF & DTOs (`SupportMessageItem`) exist; live `.NET` unreachable (`ECONNREFUSED`); backend lacks native reply threading. |
| **Message Support — Threading & Attachments** | New `PrepFordSupportService` + `/api/support/*` | None for threading/attachments in `.NET` | **MISSING (Backend)** | Unified data model supports threaded messages & validated attachments via adapter; gracefully maps legacy `SupportMessageItem` when `.NET` is connected. |

---

## 3. Future PrepFord Backend Migration Readiness

All new capabilities will be built behind explicit TypeScript service interfaces and adapter boundaries:
1. `PrepFordAiProvider` / `PrepFordAiService`
2. `PrepFordCommunityAdapter` / `PrepFordCommunityService`
3. `PrepFordSupportAdapter` / `PrepFordSupportService`
4. `PrepFordStudyPlannerAdapter` / `PrepFordStudyPlannerService`

When the dedicated PrepFord backend launches, migrating from the current `.NET`/local adapters requires only implementing the new HTTP adapter classes, mapping DTOs, and updating adapter registration—with **zero UI redesign**.
