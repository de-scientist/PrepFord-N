# PrepFord Phase N.5.1-R — Four-Identity Authenticated Acceptance

**Phase:** N.5.1-R  
**Command:** `npm run qa:auth` (not executed)  
**Status:** **BLOCKED** (Missing all 8 identity environment variables in `qa:preflight`; also blocked on pending Vercel production deployment of `23bb413c252f3f47728207c8683182aaff05f1fd`)

---

## 1. Identity Coverage Matrix

| Identity | Pathway | Tier | `qa:preflight` Status | `qa:auth` Status | Blocker |
|---|---|---|---|---|---|
| `rn_free` (RN Free) | `NCLEX_RN` | `free` | BLOCKED | NOT RUN (BLOCKED) | Missing `PREPFORD_QA_RN_FREE_EMAIL`, `PREPFORD_QA_RN_FREE_PASSWORD` |
| `rn_subscribed` (RN Subscribed) | `NCLEX_RN` | `subscribed` | BLOCKED | NOT RUN (BLOCKED) | Missing `PREPFORD_QA_RN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| `pn_free` (PN Free) | `NCLEX_PN` | `free` | BLOCKED | NOT RUN (BLOCKED) | Missing `PREPFORD_QA_PN_FREE_EMAIL`, `PREPFORD_QA_PN_FREE_PASSWORD` |
| `pn_subscribed` (PN Subscribed) | `NCLEX_PN` | `subscribed` | BLOCKED | NOT RUN (BLOCKED) | Missing `PREPFORD_QA_PN_SUBSCRIBED_EMAIL`, `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |

---

## 2. `qa:browser` Authenticated Checks Summary

During `npm run qa:browser` against `https://www.prepford.com`, all 4 authenticated checks were skipped (`UNEXECUTED [CONFIGURATION_FAILURE]`):
- `AUTH-RN-FREE-01`
- `AUTH-RN-SUB-01`
- `AUTH-PN-FREE-01`
- `AUTH-PN-SUB-01`

---

## 3. Required Next Action

1. Provision the 4 distinct QA accounts and populate the 8 identity environment variables via approved secret management.
2. Ensure Vercel production (`https://www.prepford.com`) is serving `23bb413c252f3f47728207c8683182aaff05f1fd`.
3. Run `npm run qa:preflight` followed by `$env:PREPFORD_QA_BASE_URL = "https://www.prepford.com"; npm run qa:auth`.
