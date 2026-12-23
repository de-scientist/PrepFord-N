# PREPFORD PHASE N.4.13 — QA IDENTITY CONFIGURATION REPORT

**Implementation File:** [`tests/qa/qa-config.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa/qa-config.ts)  
**Verification Tests:** [`tests/qa-preflight.test.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa-preflight.test.ts)

---

## 1. Four-Identity Configuration Model

Previous phases referenced only two credential pairs (`PREPFORD_QA_RN_EMAIL`/`PASSWORD` and `PREPFORD_QA_PN_EMAIL`/`PASSWORD`), which could not safely represent both Free and Subscribed tiers across both pathways.

Phase N.4.13 introduces four independent, explicitly selectable QA identities:

| Identity ID | Pathway | Tier | Primary Email Variable | Primary Password Variable |
|---|---|---|---|---|
| `rn_free` | `NCLEX_RN` | Free | `PREPFORD_QA_RN_FREE_EMAIL` | `PREPFORD_QA_RN_FREE_PASSWORD` |
| `rn_subscribed` | `NCLEX_RN` | Subscribed | `PREPFORD_QA_RN_SUBSCRIBED_EMAIL` | `PREPFORD_QA_RN_SUBSCRIBED_PASSWORD` |
| `pn_free` | `NCLEX_PN` | Free | `PREPFORD_QA_PN_FREE_EMAIL` | `PREPFORD_QA_PN_FREE_PASSWORD` |
| `pn_subscribed` | `NCLEX_PN` | Subscribed | `PREPFORD_QA_PN_SUBSCRIBED_EMAIL` | `PREPFORD_QA_PN_SUBSCRIBED_PASSWORD` |

Additional required QA variables:
- `PREPFORD_QA_SUPPORT_DESTINATION` — Authorized safe support-testing destination email.
- `PREPFORD_QA_BASE_URL` — Target application URL (defaults to `http://127.0.0.1:3000`).
- `PREPFORD_QA_CHROME_PATH` — Optional browser executable override.

---

## 2. Backward Compatibility & Security Safeguards

- **Legacy Alias Support:** `PREPFORD_QA_RN_EMAIL`/`PASSWORD` and `PREPFORD_QA_PN_EMAIL`/`PASSWORD` remain supported as legacy aliases **only** for `rn_free` and `pn_free` when primary variables are unset.
- **No Silent Cross-Identity Fallback:** `rn_subscribed` never falls back to `rn_free`; `pn_*` never falls back to `rn_*`.
- **Uniqueness Enforcement:** `auditQaConfiguration()` rejects configurations where any two identities share the same email address.
- **Zero Secret Exposure:** Passwords are never logged, serialized, or included in error messages or JSON outputs.
- **Placeholder Rejection:** Values such as `<...>` or `changeme` are rejected as invalid/unconfigured.
