# PREPFORD PHASE N.5.1 — RN/PN ISOLATION REPORT

**Date:** 2026-12-27  
**Classification:** **PARTIAL (UNAUTHENTICATED & BFF ISOLATION PASS; AUTHENTICATED CROSS-PATHWAY BLOCKED)**

---

## 1. Verified Isolation Controls

- **Unit & Contract Tests (`npm test`, 290/290 PASS):**
  - `Phase A: Centralized NCLEX Program Identity Configuration`
  - `Phase A: Positive and Negative Pathway Resolution & Scope Allowlist`
  - `Phase B: BFF Route Files Strict Scope Enforcement`
  - `Decision B: all 12 out-of-scope route layouts enforce notFound()`
  - `Login pathway: blocks unauthorized pathway selection when backend declares conflicting pathway or entitlement`
  - `COMM-01` & `COMM-02`: RN/PN community isolation
  - `AI-03` & `AI-05`: AI grounded context and action pathway enforcement
- **Local & Live BFF/Browser Security (`npm run qa:browser`):**
  - `BFF-ISO-01` (Unauthenticated results BFF): `HTTP 401` (`PASS` local & live)
  - `BFF-ISO-02` (Out-of-scope pathway `ATI_TEAS`): `HTTP 403` (`PASS` local & live)
  - `RN-DASH-01` & `PN-DASH-01` on `http://127.0.0.1:3099`: Verified distinct 6-step NCJMM (`Recognize Cues`, `MOC/PHA`) vs 4-step PN cycle (`Focused Data Collection`, `COC/PHT`) with zero cross-pathway leakage (`PASS` local).
- **Authenticated Cross-Pathway Acceptance (`npm run qa:auth`):** **Externally Blocked** (`BLOCKED_EXTERNAL` — requires `rn_free`, `rn_subscribed`, `pn_free`, `pn_subscribed` credentials).
