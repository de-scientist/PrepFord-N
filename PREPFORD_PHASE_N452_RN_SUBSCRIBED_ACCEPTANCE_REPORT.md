# PREPFORD — PHASE N.4.5.2 RN SUBSCRIBED ACCEPTANCE REPORT

- **Scope:** Stage C — Live authenticated RN Subscribed acceptance.
- **Environment:** Local production build (`http://localhost:3097`) connected to `https://explicitbackend.com`.
- **Test Account Category:** RN Subscribed (authorized NCLEX-RN active subscription learner).

## Exact Procedure
1. Requested account availability via `ask_question` at the start of live acceptance.
2. Confirmed with the user which of the four matrix accounts were available.

## Expected Result
- Authenticate as RN Subscribed, verify active subscription state, full RN catalogue access, full exam lifecycle (Exam, Review, Tutor modes), answer persistence, submission, and zero PN-only leakage.

## Actual Result
- **BLOCKED:** User confirmed only `RN Free` and `PN Free` accounts were available for this session; no `RN Subscribed` account was available.
- Per Section 4 (Account availability rule), no other account was substituted and no session was simulated.
- Additionally, on `/dashboards/nclex-rn/vista/subscriptions`, `GET /api/nexus/dominion/subscription/item?fetchtype=distinct&parentName=NCLEX_RN&parentTableName=program` returned HTTP `500` (`"Subscription plans service returned HTTP 500."`).

## Evidence
- User response to account availability prompt: selected `RN Free` and `PN Free` only.
- Observed `500` on `/api/nexus/dominion/subscription/item` during RN Free session.

## Status
**BLOCKED**

## Defect References
- `N452-DEF-07`: `GET /api/nexus/dominion/subscription/item` returned HTTP `500` on `/dashboards/nclex-rn/vista/subscriptions`.

## Remediation
None (blocked on account availability; cannot fabricate subscription state).

## Outstanding Dependencies
Authorized `RN Subscribed` learner account for live browser sign-in, plus backend `dominion/subscription/item` `500` resolution.
