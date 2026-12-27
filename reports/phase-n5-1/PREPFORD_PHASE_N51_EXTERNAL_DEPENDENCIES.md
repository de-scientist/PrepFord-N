# PREPFORD PHASE N.5.1 — EXTERNAL DEPENDENCIES

**Date:** 2026-12-27  
**Classification:** **EXTERNAL ADMINISTRATOR ACTION REQUIRED**

---

## 1. External Dependencies Blocking Full Phase A Closure

| Dependency | Required Action | Owner | Acceptance Evidence |
|---|---|---|---|
| Vercel Production Deployment | Deploy `origin/main` (including Phase N.5 + N.4.14 + N.5.1) to `https://www.prepford.com` (and/or fast-forward `upstream/main` if Vercel tracks `upstream`) | Authorized administrator | `https://www.prepford.com/dashboards/nclex-rn/vista/study/cheat-sheets` returns `200`; live `qa:browser` passes `RN-DASH-*`, `PN-DASH-*`, `NCLEX-*-FC-01` |
| RN Free (`PREPFORD_QA_RN_FREE_EMAIL`, `_PASSWORD`) | Provision dedicated NCLEX-RN Free QA account | Authorized administrator | `E-RN_FREE` passes in `npm run qa:auth` |
| RN Subscribed (`PREPFORD_QA_RN_SUBSCRIBED_EMAIL`, `_PASSWORD`) | Provision dedicated NCLEX-RN Subscribed QA account | Authorized administrator | `E-RN_SUBSCRIBED` passes in `npm run qa:auth` |
| PN Free (`PREPFORD_QA_PN_FREE_EMAIL`, `_PASSWORD`) | Provision dedicated NCLEX-PN Free QA account | Authorized administrator | `E-PN_FREE` passes in `npm run qa:auth` |
| PN Subscribed (`PREPFORD_QA_PN_SUBSCRIBED_EMAIL`, `_PASSWORD`) | Provision dedicated NCLEX-PN Subscribed QA account | Authorized administrator | `E-PN_SUBSCRIBED` passes in `npm run qa:auth` |
| Support Destination (`PREPFORD_QA_SUPPORT_DESTINATION`) | Authorize QA support inbox/destination | Authorized administrator | `E8` Message Support delivery confirmed |
| CPR Analyzer Product Spec | Define clinical/product meaning and backend contract (if desired) | Product owner | Approved spec & backend contract (non-blocking for N.5.1) |
