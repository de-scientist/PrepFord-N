# PREPFORD — PHASE N.4.7 BACKEND FAILURE INVESTIGATION REPORT

**Date:** 2026-12-22  
**Backend:** `https://explicitbackend.com` (`.NET Castoline`)  
**Probe Timestamp Window:** `2026-12-22T12:01:37Z` – `2026-12-22T12:02:08Z`

## Observed Dependencies & Reproduction Results

| ID | Dependency | BFF Route & Method | Upstream Route | Probe Result | Classification & Root Cause |
|---|---|---|---|---|---|
| **BE-01** | Free Access allowance | `src/lib/learner/freeAccessEntitlement.ts`, `useExamAccessGuard.tsx` | N/A | Backend omits `freeAllowance` / `freeQuestionsRemaining` fields | **Blocked (Backend-owned)** — server-side enforcement missing on `.NET Castoline` |
| **BE-02** | Subscription item | `GET /api/nexus/dominion/subscription/item` | `GET /api/castoline/nexus/subscription/items/list/distinct?fetchtype=distinct&parentName=...&parentTableName=program` | Intermittent `ETIMEDOUT 108.61.9.189:443` / `ENETUNREACH 64:ff9b::6c3d:9bd:443` on RN probe; `200 OK` on PN and `list/absolute` when connected | **Transport + Backend-owned** — upstream TCP timeouts caused BFF `catch` to emit `500` instead of retrying/returning `503` |
| **BE-03** | Subscription package | `GET/POST /api/nexus/dominion/subscription/package` | `GET /api/castoline/nexus/subscription/packages/list/distinct?fetchtype=distinct` | Intermittent `ETIMEDOUT`; `400 {"success":false,"message":"Parent Table Name is Required ⚓"}` when connected without `parentTableName` | **Blocked (Backend-owned)** — intermittent upstream `500` in authenticated runs (`7bd917c`) & TCP timeouts |
| **BE-04** | Auth logout | `POST /api/auth/logout` | `POST /api/castoline/auth/logout/sessions/distinct` | Intermittent `ETIMEDOUT`; prior authenticated `500` (`7bd917c`) | **Blocked (Backend-owned)** — requires `.NET Castoline` session revocation fix |
| **BE-05** | Historical search | `GET /api/seek?fetchtype=history` | `GET /api/castoline/strata/seek/history` | `200 OK {"success":true,"data":[]}` unauthenticated; prior authenticated `500` (`7bd917c`) | **Blocked (Backend-owned)** — authenticated history handler `500` on `.NET Castoline`; frontend `SeekModal` degrades gracefully |
| **BE-06** | RN Message Support | `GET/POST /api/auth/support/message` | `GET /api/castoline/strata/support/message/list/distinct` | `400 {"success":false,"message":"Parent Identifier is Required ⚓"}` unauthenticated; prior intermittent RN `500` (`7bd917c`) | **Blocked (Backend-owned)** — requires `.NET Castoline` RN handler stabilization & authenticated re-test |
| **BE-07** | Auth session | `GET /api/auth/session` | `GET /api/castoline/system/user/list/current` | `401 {"error":"Missing Casto authentication headers"}` when connected; intermittent `ETIMEDOUT` caused BFF `500` | **Transport-remediated in BFF + Backend-owned** — BFF now retries idempotent `GET` once and returns `503` on transport failure while preserving genuine `5xx` |

## Frontend BFF Remediation Applied (`E-03`)
- Added `BackendTransportUnavailableError` and `fetchWithBackendRetry` in `src/lib/config/backendTransport.ts` (retries idempotent `GET` once on network/TCP failure, never retries `POST`/`PUT`/`DELETE`, never swallows upstream `4xx`/`5xx`).
- Updated `src/app/api/auth/session/route.ts` and `src/app/api/nexus/dominion/subscription/item/route.ts` to use `fetchWithBackendRetry` and return `503` on transport failure instead of misleading `500`.

## Status Classification
- **Implemented:** BFF transport retry & `503` classification (`backendTransport.ts`, `auth/session/route.ts`, `subscription/item/route.ts`).
- **Unit-test verified:** `tests/phase-n4-7-remediation.test.ts` (`N47-E03`).
- **Backend verified:** Partial (`BE-02` PN/absolute `200`, `BE-05` unauthenticated `200`, `BE-07` unauthenticated `401`); authenticated `500`s and `BE-01` remain **Blocked** on `.NET Castoline`.
- **Authenticated verified:** **Blocked** (no authorized learner credentials).
- **Production verified:** Not tested.
