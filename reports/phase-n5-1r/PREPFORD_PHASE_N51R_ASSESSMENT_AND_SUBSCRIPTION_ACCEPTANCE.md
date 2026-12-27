# PrepFord Phase N.5.1-R — Assessment & Subscription Acceptance

**Phase:** N.5.1-R  
**Status:** **PARTIALLY VERIFIED / AUTHENTICATED ACCEPTANCE BLOCKED**

---

## 1. Evidence Breakdown

| Capability | Implemented | Automated Verified (`npm test`) | Live Public Production | Authenticated Production |
|---|---|---|---|---|
| Exam / Review / Tutor modes | Yes | PASS (290/290 suite) | FAIL (`RN-CAT-01`, `PN-PARITY-01` failed on stale pre-N.5 deploy) | BLOCKED (missing 4 QA identities) |
| Free Access 10-question frontend restriction & idempotency | Yes | PASS (290/290 suite) | N/A (requires learner session) | BLOCKED (missing `rn_free`, `pn_free`) |
| Subscribed pathway bypass | Yes | PASS (290/290 suite) | N/A (requires learner session) | BLOCKED (missing `rn_subscribed`, `pn_subscribed`) |
| Pre-checkout 11-point commercial disclosure (`Decision C`) | Yes | PASS (`Decision C` tests) | Not re-tested under N.5 (pending deploy) | BLOCKED |

---

## 2. Blockers

1. **Vercel Production Deployment Pending:** `https://www.prepford.com` is serving a pre-N.5 deployment (`RN-DASH-01` and `PN-DASH-01` fail on `[data-pathway]`, causing `RN-CAT-01` and `PN-PARITY-01` to skip).
2. **Missing QA Credentials:** All 4 learner identities (`rn_free`, `rn_subscribed`, `pn_free`, `pn_subscribed`) are unprovisioned (`npm run qa:preflight` exited `1`).
