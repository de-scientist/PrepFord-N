# PREPFORD — PHASE N.4.8 BACKEND OWNER HANDOVER REPORT

**Date:** 2026-12-22  
**Target System:** `.NET Castoline` (`https://explicitbackend.com`, outside accessible repository)

## 1. Open Backend Dependencies

### BE-01 / N452-DEF-11 — Authoritative Free Access Enforcement (Release-Blocking)
- **Affected Contract:** Learner/assessment session & question submission payloads.
- **Expected Behaviour:** Return learner-scoped, pathway-scoped (`NCLEX_RN` / `NCLEX_PN`) `freeAllowance` (`limit: 10`, `used`, `remaining`, `exhausted`, `scope`); atomically and idempotently consume 1 unit per unique question submission; return `403` / `freeAccessExhausted: true` when exhausted.
- **Actual Behaviour:** `freeAllowance` / `freeAccess` fields are absent (`hasFreeAllowance: false` on `2026-12-22T13:55:22.956Z` probe); no server-side 10-question cap exists.
- **Frontend Impact:** `src/lib/learner/freeAccessEntitlement.ts` (`extractBackendFreeAllowance`) is already wired to consume these fields once exposed.

### BE-02 — Authentication & Session Reliability (`auth/logout`, `system/user/list/current`) (Release-Blocking)
- **Affected Endpoints:** `GET /api/castoline/system/user/list/current`, `POST /api/castoline/auth/logout/sessions/distinct`.
- **Actual Behaviour (`2026-12-22T13:35:18.442Z`):** `system/user/list/current` timed out (`ETIMEDOUT` in `4259ms`); `logout/sessions/distinct` previously returned authenticated `500`s.
- **Required Fix:** Stabilize session lookup and session revocation handlers; eliminate `500`s.

### BE-03 — Subscription Item & Package Endpoints (Release-Blocking)
- **Affected Endpoints:** `GET /api/castoline/nexus/subscription/items/list/distinct`, `GET /api/castoline/nexus/subscription/packages/list/distinct`.
- **Actual Behaviour (`2026-12-22T13:35:18.442Z`):** RN and PN `items/list/distinct` probes both timed out (`ETIMEDOUT` in `514ms` and `494ms`); `packages/list/distinct` returned `400` without `parentTableName` and previously returned authenticated `500`s.
- **Required Fix:** Stabilize subscription item/package handlers under authenticated learner sessions.

### BE-04 — Historical Search Endpoint (`seek/history`) (Release-Blocking)
- **Affected Endpoint:** `GET /api/castoline/strata/seek/history`.
- **Actual Behaviour (`2026-12-22T13:35:18.442Z`):** `ETIMEDOUT fetch failed` (`300ms`); prior authenticated runs returned `500`.
- **Required Fix:** Stabilize authenticated search history retrieval.

### BE-05 — Authenticated RN Support-Message Submission (Release-Blocking)
- **Affected Endpoint:** `GET/POST /api/castoline/strata/support/message/*`.
- **Actual Behaviour:** Prior authenticated RN support submissions returned intermittent `500`s.
- **Required Fix:** Stabilize RN support-message `store` and `list` handlers.

### BE-06 — Backend Transport Instability & Timeouts (Release-Blocking)
- **Actual Behaviour (`2026-12-22T13:35:18.442Z` & `13:55:22.956Z`):** `5/9` total probe requests to `explicitbackend.com` failed at TCP connect with `ETIMEDOUT` (`273ms–4259ms`).
- **Required Fix:** Resolve upstream hosting/TLS/TCP/IPv6 reachability and connection timeouts on `explicitbackend.com`.
