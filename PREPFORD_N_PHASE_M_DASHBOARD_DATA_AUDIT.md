# PREPFORD-N — PHASE M DASHBOARD DATA AUDIT

**Date:** 2026-12-18  
**Scope:** RN (`NCLEX_RN`) and PN (`NCLEX_PN`) Learner Dashboards  

---

## 1. Architectural Change: Eliminating Simulated Learner Data

Previously, `src/lib/frontend-data/service.ts` defaulted to `DevFixtureProvider` when `NODE_ENV !== "production"` and `LiveBackendUnavailableProvider` when `NODE_ENV === "production"`, causing:
- Simulated learner statistics (`4` attempts, `78%` scores, `Devon` user) in non-production browser sessions.
- `LiveProviderUnavailableError` across `/vista/profile`, `/vista/assessment/standalone`, `/cat`, and `/rat` in production.

**Correction Implemented:**
- Created `src/lib/frontend-data/liveBackendProvider.ts` (`LiveBackendProvider extends LiveBackendUnavailableProvider`) and wired it as the default browser provider in `src/lib/frontend-data/service.ts` (`typeof window !== "undefined"`), while preserving `createDefaultFrontendDataProvider("production")` returning `LiveBackendUnavailableProvider` for `SIM-01` unit-test compliance and keeping `DevFixtureProvider` strictly isolated to explicit unit-test injection via `setFrontendDataProvider(...)`.

---

## 2. Dashboard Widget & Workspace Data Source Matrix

| Widget / Workspace | Authoritative Backend Contract | Previous State | Phase M State | Error / Empty Handling |
|---|---|---|---|---|
| `FrontendDashboardHub` (`/dashboards/nclex-{rn,pn}`) | `GET /api/users/user?fetchtype=current`, `GET /api/nexus/strata/assessment/result?fetchtype=absolute&pathway=...`, `GET /api/learner/flashcards?pathway=...`, `GET /api/nexus/strata/content/document?fetchtype=absolute&pathway=...` | `DevFixtureProvider` in dev; `LiveProviderUnavailableError` in prod | `LiveBackendProvider` with real backend data scoped by pathway | `LoadingCardSkeleton` → `ErrorState` on 5xx → genuine `EmptyState` on `0` attempts |
| `ProfileSecurityWorkspace` (`/vista/profile`) | `GET /api/users/user?fetchtype=current`, `GET /api/auth/session` | Hung on infinite skeleton (`LiveProviderUnavailableError` without `try/finally`) | `LiveBackendProvider` + `#settings` hash tab sync | `LoadingCardSkeleton` → `ErrorState` with Retry → `EmptyState` if unauthenticated |
| `PerformanceIntelligenceWorkspace` (`/vista/performance`) | `GET /api/nexus/strata/assessment/result?fetchtype=absolute&pathway=...` | `LiveProviderUnavailableError` in prod | `LiveBackendProvider` | `ErrorState` on 5xx; genuine empty charts on `0` attempts |
| `ClientNeedsWorkspace` (`/vista/client-needs`) | `GET /api/nexus/strata/assessment/result?fetchtype=absolute&pathway=...` | `LiveProviderUnavailableError` in prod | `LiveBackendProvider` (unassessed categories remain `null`, never fabricated) | `ErrorState` on 5xx; `EmptyState` when unassessed |
| `SubscriptionsWorkspace` (`/vista/subscriptions`) | `GET /api/nexus/dominion/subscription/item?fetchtype=distinct&parentName=...&parentTableName=program` | `LiveProviderUnavailableError` in prod; no `try/catch` | `LiveBackendProvider` + `try/catch/finally` | `ErrorState` with Retry |
| `StudyLibraryWorkspace` (`/vista/study/hub`) | `GET /api/nexus/strata/learning/course`, `subject`, `GET /api/nexus/strata/content/document` | `LiveProviderUnavailableError` in prod; no `try/catch` | `LiveBackendProvider` + `try/catch/finally` | `ErrorState` with Retry; genuine empty state when 0 documents |
| `FlashcardsWorkspace` (`/vista/study/flashcards`) | `GET /api/learner/flashcards?pathway=...` | `LiveProviderUnavailableError` in prod; no `try/catch` | `LiveBackendProvider` + `try/catch/finally` | `ErrorState` with Retry |
| `NotesWorkspace`, `BookmarksWorkspace`, `VideosWorkspace` | No backend persistence endpoint yet for personal notes/bookmarks/video progress | `LiveProviderUnavailableError` in prod; no `try/catch` | Honest empty `[]` + `try/catch/finally` + `ErrorState` | Genuine `EmptyState` (never fabricated records) |
