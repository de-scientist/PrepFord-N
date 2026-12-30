# PrepFord Phase N.5.1-S — External Blockers & Owners

**Phase:** N.5.1-S  
**Status:** **3 EXTERNAL BLOCKERS REMAIN**

---

## 1. Blocker Register

| # | Blocker | Current State | Responsible Owner | Exact Action Required |
|---|---|---|---|---|
| 1 | Vercel production deployment access | No `vercel` CLI, no `.vercel/` link, no `VERCEL_TOKEN`; `www.prepford.com` still returns HTTP 404 on all 10 N.5 routes | **Vercel Project Operator** | Deploy/promote exact commit `23bb413c252f3f47728207c8683182aaff05f1fd` (`origin/main`) to `https://www.prepford.com`; return Deployment ID, URL, commit SHA, and Ready status |
| 2 | Four authorized QA learner identities | All 8 `PREPFORD_QA_{RN,PN}_{FREE,SUBSCRIBED}_{EMAIL,PASSWORD}` env vars missing (`qa:preflight` exit 1) | **Project Administrator** | Provision 4 distinct non-production QA accounts (`rn_free`, `rn_subscribed`, `pn_free`, `pn_subscribed`) and inject via approved secret management |
| 3 | Authorized Message Support destination | `PREPFORD_QA_SUPPORT_DESTINATION` missing (`qa:preflight` exit 1) | **Project Administrator** | Authorize a safe QA support email destination, set `PREPFORD_QA_SUPPORT_DESTINATION`, and enable delivery confirmation |

---

## 2. Unresolved Product Requirement (Non-Blocking for N.5.1-S Closure)

- **CPR Analyzer:** Remains **PENDING PRODUCT AND BACKEND CONTRACT CLARIFICATION**. No clinical scoring, backend contract, or placeholder UI was invented.
