# PREPFORD-N — PHASE N.2 F-02 VERIFICATION REPORT

**Date:** 2026-12-18  
**Finding:** `F-02` (PN Assessment Lifecycle in Production)  
**Status:** **OPEN — PARTIALLY VERIFIED**

---

## 1. Current Evidence

- **Implemented & Automated-Tested:**
  - `LiveBackendProvider` preserves declared PN pathway (`declaredPathway`).
  - PN exam cards route to `/web/nclex-pn/vista/exam/generic?mode=Practice&identifier=...`.
  - `answeredCount` counts only persisted (`!dirty && !error`) answers; error toasts stay visible `5000ms`.
  - `PerformanceIntelligenceWorkspace` fixed (`N2-02`) so PN attempts load in live mode without `listQuestions()` rejection.
- **Blocked in Production:**
  - No authorized subscribed NCLEX-PN learner account with remaining assessment attempts was provided in the browser session.
  - Additionally, live `https://www.prepford.com` is not yet deployed with Phase N / N.1 / N.2 fixes (`N2-04`).

---

## 2. Required Steps to Close F-02

1. Deploy the verified Phase N / N.1 / N.2 build to `https://www.prepford.com`.
2. Sign in to `https://www.prepford.com/auth/login` using an authorized subscribed **NCLEX-PN** learner account with remaining attempts (user enters credentials directly in the browser).
3. Verify direct landing on `/dashboards/nclex-pn` and `NCLEX-PN` sidebar identity.
4. Execute the full PN assessment lifecycle (catalogue -> overview -> instructions -> start -> backend question delivery -> answer selection & persistence -> timer persistence & reload restoration -> finalization -> backend scoring -> results retrieval -> attempt-history update -> PN progress isolation).
