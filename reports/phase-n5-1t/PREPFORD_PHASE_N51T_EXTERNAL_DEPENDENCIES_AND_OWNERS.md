# PrepFord Phase N.5.1-T — External Dependencies and Owners

**Objective:** Document all unresolved external blockers, exact required actions, owners, and post-unblock resumption sequence.

## Starting Baseline
- Three external dependencies were identified in Phase N.5.1-S.

## Actual Execution
Re-verified all three external dependencies in Phase N.5.1-T; all three remain unresolved.

## Evidence & Owner Handover Matrix

| Dependency | Current State | Required Action | Responsible Owner | Checks Unblocked Immediately After |
|---|---|---|---|---|
| **1. Vercel Production Deployment** | `vercel` CLI absent, `.vercel/` absent, `VERCEL_TOKEN`/`VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` unset; `www.prepford.com` returns `404` on all 10 N.5 routes | Deploy/promote exact SHA `23bb413c252f3f47728207c8683182aaff05f1fd` (`origin/main`) to `https://www.prepford.com`. Return Deployment ID, Deployment URL, source SHA, production alias, Ready status, and timestamp. | **Vercel Project Operator** | Core route live acceptance, 10 N.5 routes live acceptance, 16 exam layouts live acceptance, `qa:matrix` and `qa:browser` re-run |
| **2. Four QA Learner Identities** | All 8 `PREPFORD_QA_*` variables `UNSET`; `qa:preflight` exited `1` (`EXTERNAL ADMINISTRATOR ACTION REQUIRED`) | Provision distinct `rn_free`, `rn_subscribed`, `pn_free`, `pn_subscribed` accounts and supply via approved secret management (do not paste secrets into chat). | **Project Administrator** | `npm run qa:preflight`, `npm run qa:auth`, authenticated 16-layout / Exam-Review-Tutor / Free-Access / Subscription / RN-PN isolation checks |
| **3. Authorized Support Destination** | `PREPFORD_QA_SUPPORT_DESTINATION` `UNSET` | Configure `PREPFORD_QA_SUPPORT_DESTINATION` via approved secret management pointing to an authorized QA receiving channel. | **Project Administrator** | Live Message Support submission & actual external delivery confirmation |

## Status
**BLOCKED** — External operator and administrator actions required.

## Remaining Limitations
- No local workaround can or may bypass these external dependencies.

## Relevant Identifiers
- Approved release SHA: `23bb413c252f3f47728207c8683182aaff05f1fd`

## Responsible Owner
- **Vercel Project Operator** & **Project Administrator**.
