# PREPFORD-N — NCLEX-RN & NCLEX-PN COMMUNITIES IMPLEMENTATION REPORT

**Phase:** E — NCLEX-RN & NCLEX-PN Communities  
**Status:** Implemented & Unit-Tested (Backend Community API Pending)

## 1. Summary of Changes
- **Domain & Service (`src/lib/community/types.ts`, `src/lib/community/service.ts`):**
  - Shared community service with strict `NCLEX_RN` vs `NCLEX_PN` isolation.
  - **Shared 10-Interaction Free Allowance:** Tracked per learner account across both RN and PN (`SHARED_FREE_INTERACTION_LIMIT = 10`). Reports, failed requests, and duplicate identical votes do NOT consume allowance.
  - Offline queue helpers (`enqueueCommunityOperation`, `listPendingCommunityOperations`, `clearPendingCommunityOperations`).
- **BFF Route (`src/app/api/community/route.ts`):**
  - Enforces pathway validation, session verification, and `403` cross-pathway rejection; returns `backendPersistenceSupported: false` and `501` on POST until the `.NET`/PrepFord backend community endpoint is available.
- **Shared UI (`src/components/community/CommunityWorkspace.tsx`):**
  - Mounted at `/dashboards/nclex-rn/vista/community` and `/dashboards/nclex-pn/vista/community` and linked in `PrepFordWorkspaceNav.tsx`.
  - Supports categories, search, sorting, pagination, post creation, owned post edit/delete, threaded replies, voting, pinning/starring, reporting, offline status, and "Ask AI" context integration.

## 2. Classification
- **Implemented & Tested:** `COMM-01` and `COMM-02` verify pathway isolation, shared 10-interaction allowance, report exclusion, and ownership checks.
- **Backend-Dependent:** Authoritative server-side community persistence and entitlement enforcement await the dedicated PrepFord backend.
