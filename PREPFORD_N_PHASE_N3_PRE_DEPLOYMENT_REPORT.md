# PREPFORD-N — PHASE N.3 PRE-DEPLOYMENT REPORT

**Date:** 2026-12-18  
**Target URL:** `https://www.prepford.com`  
**Verification Scope:** Read-only unauthenticated production smoke test (no sign-in performed, no state modified)

---

## 1. Pre-Deployment Production Baseline

| Route | HTTP Status | Observed Behavior | Result |
|---|---|---|---|
| `/auth/login` | `200 OK` | `PrepFord NCLEX \| Candidate Sign In`; `NCLEX-RN` (default checked) and `NCLEX-PN` radiogroup; PrepFord branding; `GET /api/auth/session` `200` | **PASS** |
| `/pages/seek?q=nclex` | `200 OK` | `PrepFord NCLEX \| Search Resources`; read-only `"nclex"` query returned `301 result(s)` (`300` Exams, `1` Question) | **PASS** |
| `/dashboards/nclex-rn` | `200 OK` | **Does NOT fail closed.** Renders simulated dashboard with banner: `"Frontend Development Mode — Simulated Data: Backend integration is paused for Phase K. Interactions, adaptive progression, and saved changes run against an isolated local development provider."` | **FAIL (`N2-04`)** |
| `/dashboards/nclex-pn` | `200 OK` | **Does NOT fail closed.** Renders simulated dashboard with banner: `"Frontend Development Mode — Simulated Data: Backend integration is paused for Phase K. Interactions, adaptive progression, and saved changes run against an isolated local development provider."` | **FAIL (`N2-04`)** |

---

## 2. Deployment Drift Confirmation (`N2-04`)

- **Confirmed:** `N2-04` **still exists** on `https://www.prepford.com`.
- Production is still serving a pre-Phase-N build where unauthenticated dashboard requests fall back to simulated Phase K data instead of failing closed (`401` / `"Pathway Unavailable"`).
- **Evidence:** Host-verified browser session `8f0d55ea-1947-4a1b-ae30-4a85c44a897e` (`visited_origins: https://www.prepford.com`, `blocked_origins: none`, `final_step_26.png`).
