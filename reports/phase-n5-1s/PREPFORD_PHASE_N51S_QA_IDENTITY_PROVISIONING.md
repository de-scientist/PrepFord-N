# PrepFord Phase N.5.1-S — QA Identity Provisioning

**Phase:** N.5.1-S  
**Status:** **BLOCKED** (`EXTERNAL ADMINISTRATOR ACTION REQUIRED`)

---

## 1. Source of Truth Inspection

Inspected `tests/qa/qa-config.ts` and `tests/qa/qa-preflight.ts`. `QA_IDENTITY_SPECS` requires four independent learner accounts with distinct email addresses (no cross-pathway or tier fallback):

| Identity ID | Label | Pathway | Subscription Tier | Required Email Variable | Required Password Variable |
|---|---|---|---|---|---|
| `rn_free` | RN Free | `NCLEX_RN` | `free` | `PREPFORD_QA_RN_FREE_EMAIL` | `PREPFORD_QA_RN_FREE_PASSWORD` |
| `rn_subscribed` | RN Subscribed | `NCLEX_RN` | `subscribed` | `PREPFORD_QA_RN_SUBSCRIBED_EMAIL` | `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| `pn_free` | PN Free | `NCLEX_PN` | `free` | `PREPFORD_QA_PN_FREE_EMAIL` | `PREPFORD_QA_PN_FREE_PASSWORD` |
| `pn_subscribed` | PN Subscribed | `NCLEX_PN` | `subscribed` | `PREPFORD_QA_PN_SUBSCRIBED_EMAIL` | `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |

---

## 2. Preflight & Secret Environment Check

- `npm run qa:preflight` exited with code `1` and status `EXTERNAL ADMINISTRATOR ACTION REQUIRED`.
- Key-only inspection of `.env.local` confirmed no `PREPFORD_QA_*` identity variables are present.
- No administrative provisioning access to ExplicitBackend or production secret management exists in this environment.

---

## 3. Administrator Handoff

1. Provision 4 distinct non-production QA learner accounts matching the pathway/tier matrix above (must use unique emails; do not reuse real learner accounts).
2. Inject all 8 environment variables via approved secret management or local shell environment (never commit to Git or `.env.example`).
3. Verify readiness by running:
   ```powershell
   npm run qa:preflight
   ```
