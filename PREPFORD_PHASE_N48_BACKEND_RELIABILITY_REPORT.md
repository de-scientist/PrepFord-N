# PREPFORD — PHASE N.4.8 BACKEND RELIABILITY REPORT

**Date:** 2026-12-22  
**Backend:** `https://explicitbackend.com` (`.NET Castoline`)  
**Probe Window:** `2026-12-22T13:35:18.442Z` – `2026-12-22T13:55:22.956Z`

## 1. Live Endpoint Probe Results (Sanitized)

| Dependency | Method & Upstream Path | Result | Latency | Classification |
|---|---|---|---|---|
| `BE-02` / `BE-07` | `GET /api/castoline/system/user/list/current` | `ERROR ETIMEDOUT fetch failed` | `4259ms` | Transport failure (upstream TCP timeout) |
| `BE-03` | `GET /api/castoline/nexus/subscription/items/list/distinct?fetchtype=distinct&parentName=NCLEX-RN&parentTableName=program` | `ERROR ETIMEDOUT fetch failed` | `514ms` | Transport failure (upstream TCP timeout) |
| `BE-03` | `GET /api/castoline/nexus/subscription/items/list/distinct?fetchtype=distinct&parentName=NCLEX-PN&parentTableName=program` | `ERROR ETIMEDOUT fetch failed` | `494ms` | Transport failure (upstream TCP timeout) |
| `BE-03` | `GET /api/castoline/nexus/subscription/packages/list/distinct?fetchtype=distinct` | `400 {"success":false,"message":"Parent Table Name is Required ⚓"}` | `4307ms` | Validation response (connected) |
| `BE-04` | `GET /api/castoline/strata/seek/history` | `ERROR ETIMEDOUT fetch failed` | `300ms` | Transport failure (upstream TCP timeout) |
| `BE-05` | `GET /api/castoline/strata/support/message/list/distinct` | `400 {"success":false,"message":"Fetch Type is Required ⚓"}` | `246ms` | Validation response (connected) |
| `BE-02` | `POST /api/castoline/auth/logout/sessions/distinct` | `400 {"error":"Missing headers"}` | `973ms` | Auth/header validation (connected) |

## 2. BFF Transport & Retry Verification (`src/lib/config/backendTransport.ts`)
- `fetchWithBackendRetry`: retries idempotent `GET` once (`maxAttempts = 2`) on transport failure; never retries `POST`/`PUT`/`DELETE` (`maxAttempts = 1`).
- Genuine upstream `4xx`/`5xx` responses are returned immediately without retry and are never converted to `200`.
- `BackendTransportUnavailableError` maps to `HTTP 503` in `src/app/api/auth/session/route.ts` and `src/app/api/nexus/dominion/subscription/item/route.ts`.
- Verified by `tests/phase-n4-7-remediation.test.ts` (`N47-E03`, passing).

## 3. Conclusion
- **BE-06 (Transport instability):** Confirmed active (`4/7` probe requests failed with `ETIMEDOUT` in `300ms–4259ms`).
- **BE-02..BE-05:** Authenticated behavior remains **BLOCKED** pending `.NET Castoline` stabilization and authorized test accounts.
