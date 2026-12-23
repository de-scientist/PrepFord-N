# PREPFORD — PHASE N.4.5.2 REGRESSION AND SECURITY REPORT

- **Scope:** Stage J — Regression and security verification across automated suites and live authenticated browser checks.
- **Environment:** Local workspace `C:\Users\gitau\Documents\PrepFord-N` & local production server `http://localhost:3097`.
- **Test Account Category:** Automated suite + RN Free, PN Free.

## Exact Procedure
1. Executed full `npm test` suite (`243` tests) covering N.4.3, N.4.4, N.4.5, N.4.5.1, security (`SEC-01`–`SEC-03`), AI (`AI-01`–`AI-07`), and isolation.
2. Verified live authenticated browser behaviour for credential/secret hygiene, answer-key stripping in Exam Mode, pathway isolation, and protected-route behaviour after sign-out.

## Expected Result
- Zero secret leaks in client code/logs, Exam Mode answer keys stripped, safe return URLs, and all regression suites passing.

## Actual Result
- **Automated Regression & Security:** `243/243` tests passed (`0` failed, `0` skipped).
- **Live Security Observations:**
  - Exam Mode stripped answer keys/rationales in both RN Free and PN Free.
  - PrepFord AI kept `GEMINI_API_KEY` strictly server-side (`200` on authenticated `/api/ai-tutor/chat`).
  - **Protected Route Gap (`N452-DEF-05`):** After RN sign-out (`POST /api/auth/logout` -> `500`), navigating to `/dashboards/nclex-rn` returned HTTP `200` rendering an unauthenticated shell (`"Sign In"` button) instead of redirecting to `/auth/login` (though `/api/users/user?fetchtype=current` failed closed with `401`).
  - **Global Search Cross-Pathway Leakage (`N452-DEF-12`):** `/api/seek` returned mixed RN/PN/legacy results.
  - **Backend Allowance Enforcement Gap (`N452-DEF-11`):** Free Access 10-question cap is enforced client-side only (`localStorage`).

## Evidence
- `npm test` output (`243/243` pass).
- Live browser network & UI observations.

## Status
**PARTIAL PASS / GAPS DOCUMENTED**

## Defect References
- `N452-DEF-05`, `N452-DEF-11`, `N452-DEF-12`.

## Remediation
No code changes made; existing tests and security guards preserved intact.

## Outstanding Dependencies
Backend `freeAllowance` enforcement, `/api/seek` pathway scoping, and dashboard route redirect guard.
