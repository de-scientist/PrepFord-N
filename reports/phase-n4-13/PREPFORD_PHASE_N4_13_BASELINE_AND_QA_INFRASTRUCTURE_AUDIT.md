# PREPFORD PHASE N.4.13 — BASELINE AND QA INFRASTRUCTURE AUDIT

**Phase:** N.4.13 (QA Infrastructure Provisioning, Test Account Enablement & Authenticated Acceptance Execution)  
**Starting Baseline SHA:** `b8385d4796c9bec35ac8c9b05606d8163b9f32c1`  
**Feature Branch:** `feature/phase-n413-qa-infrastructure-acceptance`  
**Remotes Verified:** `origin` (`de-scientist/PrepFord-N.git`) and `upstream` (`rhenisstate-stack/PrepFord.git`) — both at `b8385d4796c9bec35ac8c9b05606d8163b9f32c1`  
**Working Tree Note:** Untracked `reports/phase-n4-12/` was present on disk prior to Phase N.4.13 and left completely untouched.

---

## QA Infrastructure Readiness Matrix

| Area | State | Findings & Evidence |
|---|---|---|
| Playwright / Browser Runner (`tests/browser-qa.spec.ts`) | **IMPLEMENTED / VERIFIED** | Uses `playwright-core` via `npm run qa:browser`. Covers security headers, unauthenticated BFF 401/403 guards, RN/PN dashboard clinical differentiation, Study Hub, SM-2 Flashcards, and 5 responsive viewports. |
| Four-Identity QA Configuration (`tests/qa/qa-config.ts`) | **IMPLEMENTED / AUTOMATED VERIFIED** | Replaced two-pair assumption (`PREPFORD_QA_RN_*`, `PREPFORD_QA_PN_*`) with 4 independent identities (`rn_free`, `rn_subscribed`, `pn_free`, `pn_subscribed`) plus legacy alias support for `rn_free`/`pn_free` only. |
| Deterministic QA Preflight (`tests/qa/qa-preflight.ts`) | **IMPLEMENTED / AUTOMATED VERIFIED** | Added `npm run qa:preflight` with 4-state classification (`CONFIGURATION READY`, `CONFIGURATION INCOMPLETE`, `INFRASTRUCTURE UNAVAILABLE`, `EXTERNAL ADMINISTRATOR ACTION REQUIRED`) and zero secret exposure. |
| Authenticated E2E Acceptance (`tests/qa/authenticated-acceptance.spec.ts`) | **IMPLEMENTED / BLOCKED BY EXTERNAL CONFIGURATION** | Added `npm run qa:auth` covering E1–E8 with explicit `--identity` selection, failure classification, and strict non-fallback. Live execution blocked until administrator provisions 4 accounts and sets env vars. |
| RN/PN Pathway Isolation & Auth Guards | **VERIFIED** | `src/lib/auth/learnerAuthorization.ts` and `PrepFordLoginForm.tsx` enforce pathway selection and strip client-spoofed identity params. |
| Free Access 10-Question UX Control | **VERIFIED** | `src/lib/learner/freeAccessEntitlement.ts` enforces 10-question cap for unsubscribed learners and full bypass for backend-confirmed subscribers. Remains a frontend UX control. |
| Message Support Integration (`src/app/api/auth/support/message/route.ts`) | **IMPLEMENTED / BLOCKED BY EXTERNAL CONFIGURATION** | BFF forwards authenticated learner support messages to `/api/castoline/strata/support/message/*`. Live acceptance requires `PREPFORD_QA_SUPPORT_DESTINATION` authorization. |
| CI / GitHub Workflows | **MISSING** | No `.github/workflows/` directory exists in the repository; all quality gates run via `package.json` scripts. |
