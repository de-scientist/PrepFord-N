# PREPFORD — PHASE N.4.6 BACKEND COORDINATION REPORT

**Date:** 2026-12-22
**Backend:** `https://explicitbackend.com` (.NET Castoline)

## Contract & Boundary Integrity
- No speculative backend routes, DTOs, or query parameters were invented in `src/app/api/`.

## Observed Backend-Owned Dependencies

| Dependency | Observed Behaviour | Classification | Required Backend Action |
|---|---|---|---|
| `freeAllowance` | Backend omits `freeAllowance` / `freeQuestionsRemaining` fields | **Blocked** (Backend-owned) | Implement learner-scoped, RN/PN pathway-scoped 10-question allowance tracking, idempotent consumption, reload continuity, concurrency protection, `403`/exhausted response, and subscription transition on `.NET Castoline`. |
| `auth/logout` | Intermittent HTTP `500` observed in prior live run (`7bd917c`) | **Blocked** (Backend-owned) | Inspect server logs for `/api/castoline/auth/logout/sessions/distinct` and stabilize session revocation. |
| `dominion/subscription/item` | HTTP `500` observed on `/nclex-rn` and intermittent `500` on `/nclex-pn` during Phase N.4.6 browser sweep (`localhost:3097`) | **Blocked** (Backend-owned, **Browser verified** symptom) | Stabilize `/api/castoline/nexus/subscription/items/list/distinct` on `explicitbackend.com`. |
| `dominion/subscription/package` | HTTP `500` observed in prior live run (`7bd917c`) | **Blocked** (Backend-owned) | Stabilize `/api/castoline/nexus/dominion/subscription/package/*` on `explicitbackend.com`. |
| `seek?fetchtype=history` | HTTP `500` observed in prior live run (`7bd917c`); frontend `SeekModal` degrades gracefully to `[]` without false success | **Blocked** (Backend-owned) | Stabilize `/api/castoline/strata/seek/history` on `explicitbackend.com`. |
| RN `support/message` | Intermittent upstream HTTP `500` for RN while PN returned `200` (`7bd917c`) | **Blocked** (Backend-owned) | Investigate pathway-specific failure in `.NET Castoline` support message handler. |
| `/api/auth/session` | Intermittent `500` observed on `/auth/login?pathway=NCLEX_PN` during Phase N.4.6 browser sweep | **Blocked** (Backend-owned, **Browser verified** symptom) | Stabilize `/api/castoline/system/user/list/current` upstream reliability. |
