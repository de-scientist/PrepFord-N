# PREPFORD — PHASE N.4.5.2 PN SUBSCRIBED ACCEPTANCE REPORT

- **Scope:** Stage E — Live authenticated PN Subscribed acceptance.
- **Environment:** Local production build (`http://localhost:3097`) connected to `https://explicitbackend.com`.
- **Test Account Category:** PN Subscribed (authorized NCLEX-PN active subscription learner).

## Exact Procedure
1. Requested account availability via `ask_question` at the start of live acceptance.
2. Confirmed with the user which of the four matrix accounts were available.

## Expected Result
- Authenticate as PN Subscribed, verify active subscription state, full PN catalogue access, full exam lifecycle (Exam, Review, Tutor modes), answer persistence, submission, and zero RN-only leakage.

## Actual Result
- **BLOCKED:** User confirmed only `RN Free` and `PN Free` accounts were available for this session; no `PN Subscribed` account was available.
- Per Section 4 (Account availability rule), no other account was substituted and no session was simulated.
- Additionally, `GET /api/nexus/dominion/subscription/package?fetchtype=discrete` returned HTTP `500` during PN Free session.

## Evidence
- User response to account availability prompt: selected `RN Free` and `PN Free` only.
- Observed `500` on `/api/nexus/dominion/subscription/package` during PN Free session.

## Status
**BLOCKED**

## Defect References
- `N452-DEF-10`: `GET /api/nexus/dominion/subscription/package` returned HTTP `500`.

## Remediation
None (blocked on account availability; cannot fabricate subscription state).

## Outstanding Dependencies
Authorized `PN Subscribed` learner account for live browser sign-in, plus backend `dominion/subscription/package` `500` resolution.
