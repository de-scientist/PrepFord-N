# PREPFORD PHASE N.4.13 — AUTHORIZED ACCOUNT PROVISIONING RUNBOOK

**Purpose:** Step-by-step operator runbook for provisioning the four independent QA learner identities and authorizing a safe Message Support testing destination on `ExplicitBackend` without modifying backend source code or exposing secrets.

---

## 1. Required Accounts & Entitlements

| Identity | Pathway | Subscription Status | Free Access Eligibility | Required Permissions |
|---|---|---|---|---|
| **RN Free** | `NCLEX_RN` | **None / Inactive** | Eligible (10-question cap) | Standard Learner (`role=Learner`), email verified |
| **RN Subscribed** | `NCLEX_RN` | **Active Paid Subscription** | Bypassed (Full Access) | Standard Learner (`role=Learner`), email verified |
| **PN Free** | `NCLEX_PN` | **None / Inactive** | Eligible (10-question cap) | Standard Learner (`role=Learner`), email verified |
| **PN Subscribed** | `NCLEX_PN` | **Active Paid Subscription** | Bypassed (Full Access) | Standard Learner (`role=Learner`), email verified |

> [!IMPORTANT]
> - All four accounts **must use distinct email addresses** (never share an account between RN and PN, or between Free and Subscribed).
> - Never use personal production accounts as QA accounts.
> - Confirm with the `ExplicitBackend` administrator how pathway assignment (`NCLEX_RN` vs `NCLEX_PN`) and subscription records are provisioned in the admin system.

---

## 2. Support QA Destination Authorization

1. Authorize a dedicated non-customer test inbox (e.g. a QA team mailbox) for `PREPFORD_QA_SUPPORT_DESTINATION`.
2. Confirm that test submissions routed through `/api/auth/support/message` do not trigger notifications to real production customers.
3. Verify delivery by checking the authorized QA inbox for the timestamped `[QA-N413-...]` marker after running `npm run qa:auth`.

---

## 3. Secure Secret Configuration

Populate the following environment variables in the operator's local shell or CI secret store (never commit to Git or `.env.example`):

```powershell
$env:PREPFORD_QA_BASE_URL = "http://127.0.0.1:3000" # or approved staging/prod URL
$env:PREPFORD_QA_RN_FREE_EMAIL = "<provisioned-rn-free-email>"
$env:PREPFORD_QA_RN_FREE_PASSWORD = "<provisioned-rn-free-password>"
$env:PREPFORD_QA_RN_SUBSCRIBED_EMAIL = "<provisioned-rn-subscribed-email>"
$env:PREPFORD_QA_RN_SUBSCRIBED_PASSWORD = "<provisioned-rn-subscribed-password>"
$env:PREPFORD_QA_PN_FREE_EMAIL = "<provisioned-pn-free-email>"
$env:PREPFORD_QA_PN_FREE_PASSWORD = "<provisioned-pn-free-password>"
$env:PREPFORD_QA_PN_SUBSCRIBED_EMAIL = "<provisioned-pn-subscribed-email>"
$env:PREPFORD_QA_PN_SUBSCRIBED_PASSWORD = "<provisioned-pn-subscribed-password>"
$env:PREPFORD_QA_SUPPORT_DESTINATION = "<authorized-qa-support-inbox>"
```

---

## 4. Verification & Readiness Checklist

- [ ] RN Free account provisioned on `NCLEX_RN` with **no** active subscription.
- [ ] RN Subscribed account provisioned on `NCLEX_RN` with **active** subscription.
- [ ] PN Free account provisioned on `NCLEX_PN` with **no** active subscription.
- [ ] PN Subscribed account provisioned on `NCLEX_PN` with **active** subscription.
- [ ] Safe support-testing destination authorized.
- [ ] All 9 environment variables populated securely outside source control.
- [ ] `npm run qa:preflight` outputs `STATUS: CONFIGURATION READY` (exit code `0`).
- [ ] `npm run qa:auth` executes E1–E8 without `BLOCKED_EXTERNAL` or `CONFIGURATION_FAILURE`.
