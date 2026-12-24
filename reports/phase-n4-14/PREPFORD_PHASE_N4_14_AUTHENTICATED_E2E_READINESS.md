# PREPFORD PHASE N.4.14 — AUTHENTICATED E2E READINESS

**Phase:** N.4.14  
**Command:** `npm run qa:auth` (`PREPFORD_QA_BASE_URL=http://127.0.0.1:3099`)  
**Exit Code:** `1`  
**Summary:** `Total: 4 | Passed: 0 | Failed: 0 | Blocked: 4`

---

## 1. Execution Results (E1–E8)

| Scenario | Identity / Scope | Status | Failure Class | Detail |
|---|---|---|---|---|
| E1 (`E-RN_FREE`) | `rn_free` (`NCLEX_RN`, Free) | **BLOCKED** | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_RN_FREE_EMAIL`, `PREPFORD_QA_RN_FREE_PASSWORD` |
| E2 (`E-RN_SUBSCRIBED`) | `rn_subscribed` (`NCLEX_RN`, Subscribed) | **BLOCKED** | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_RN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| E3 (`E-PN_FREE`) | `pn_free` (`NCLEX_PN`, Free) | **BLOCKED** | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_PN_FREE_EMAIL`, `PREPFORD_QA_PN_FREE_PASSWORD` |
| E4 (`E-PN_SUBSCRIBED`) | `pn_subscribed` (`NCLEX_PN`, Subscribed) | **BLOCKED** | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_PN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |
| E5 | Cross-pathway isolation (`NCLEX_RN` <-> `NCLEX_PN`) | **BLOCKED** | `BLOCKED_EXTERNAL` | Awaits provisioned accounts |
| E6 | Assessment modes (`Exam`, `Review`, `Tutor`) | **BLOCKED** | `BLOCKED_EXTERNAL` | Awaits provisioned accounts |
| E7 | Learner history (`/vista/assessment/exams/reports/distinct`) | **BLOCKED** | `BLOCKED_EXTERNAL` | Awaits provisioned accounts |
| E8 | Message Support (`PREPFORD_QA_SUPPORT_DESTINATION`) | **BLOCKED** | `BLOCKED_EXTERNAL` | Missing `PREPFORD_QA_SUPPORT_DESTINATION` |

---

## 2. Suite Readiness & Policy Compliance

- Explicit `--identity=` selection (`rn_free`, `rn_subscribed`, `pn_free`, `pn_subscribed`, `all`) is preserved in [`tests/qa/authenticated-acceptance.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa/authenticated-acceptance.spec.ts).
- Learner history route check targets `/dashboards/${slug}/vista/assessment/exams/reports/distinct`.
- No mocks were substituted for real authenticated acceptance, and no `.env*` files were modified.
