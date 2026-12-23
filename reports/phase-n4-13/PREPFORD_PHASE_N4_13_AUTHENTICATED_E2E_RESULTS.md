# PREPFORD PHASE N.4.13 — AUTHENTICATED E2E RESULTS

**Harness:** [`tests/qa/authenticated-acceptance.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa/authenticated-acceptance.spec.ts) (`npm run qa:auth`)  
**Browser Spec:** [`tests/browser-qa.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/browser-qa.spec.ts) (`npm run qa:browser`)

---

## Scenario Status Matrix (E1–E8)

| Scenario | Identity / Scope | State | Notes |
|---|---|---|---|
| **E1 — RN Free** | `rn_free` (`NCLEX_RN`, Free) | **BLOCKED BY EXTERNAL CONFIGURATION** | `PREPFORD_QA_RN_FREE_EMAIL` / `PREPFORD_QA_RN_FREE_PASSWORD` not populated |
| **E2 — RN Subscribed** | `rn_subscribed` (`NCLEX_RN`, Subscribed) | **BLOCKED BY EXTERNAL CONFIGURATION** | `PREPFORD_QA_RN_SUBSCRIBED_EMAIL` / `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` not populated |
| **E3 — PN Free** | `pn_free` (`NCLEX_PN`, Free) | **BLOCKED BY EXTERNAL CONFIGURATION** | `PREPFORD_QA_PN_FREE_EMAIL` / `PREPFORD_QA_PN_FREE_PASSWORD` not populated |
| **E4 — PN Subscribed** | `pn_subscribed` (`NCLEX_PN`, Subscribed) | **BLOCKED BY EXTERNAL CONFIGURATION** | `PREPFORD_QA_PN_SUBSCRIBED_EMAIL` / `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` not populated |
| **E5 — Cross-pathway isolation** | `cross_pathway` | **AUTOMATED VERIFIED (Unit/BFF) / LIVE AUTH BLOCKED** | Unauthenticated BFF isolation & `filterRecordsByLearnerPathway` verified in `npm test`; live authenticated check awaits 4 accounts |
| **E6 — Assessment modes (Exam, Review, Tutor)** | `rn_*` / `pn_*` | **AUTOMATED VERIFIED / LIVE AUTH BLOCKED** | Integrity stripping & 16 exam layouts verified in `npm test` (`N411-D`); live authenticated flow awaits 4 accounts |
| **E7 — Learner history** | `rn_*` / `pn_*` | **IMPLEMENTED / LIVE AUTH BLOCKED** | Live history route verification implemented in `qa:auth`; awaits 4 accounts |
| **E8 — Message Support** | `support` | **BLOCKED BY EXTERNAL CONFIGURATION** | `PREPFORD_QA_SUPPORT_DESTINATION` not populated |

No blocked scenarios were skipped or mocked to force a pass.
