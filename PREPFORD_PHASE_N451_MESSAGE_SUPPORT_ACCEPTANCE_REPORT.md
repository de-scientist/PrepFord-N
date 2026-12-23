# PREPFORD — PHASE N.4.5.1 MESSAGE SUPPORT ACCEPTANCE REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements` (`abe2dd3`)

---

## 1. Observed Behavior

- **Public Homepage (`/`):** Navbar includes Message Support link to `/auth/support` (`supportLinks: 1`), and `FloatingSupportWidget` (`Open PrepFord Support` button) is rendered.
- **`/auth/support`:** Page loads HTTP 200 with support form (`hasForm: true`) and zero legacy Qlex/QuizNurse/Castoline branding.
- **RN & PN Dashboards (`/dashboards/nclex-rn`, `/dashboards/nclex-pn`):** `PrepFordWorkspaceNav` renders Message Support icon linking to `/dashboards/nclex-rn/vista/support` and `/dashboards/nclex-pn/vista/support` respectively; `FloatingSupportWidget` is removed from dashboard layouts to avoid overlap.
- **BFF contract:** `/api/auth/support/message` enforces learner session, valid `fetchtype`, and blocks `DELETE` (verified by `LJ-05` in `npm test`).

## 2. Verification Classification

- **Implemented:** Yes.
- **Automated-test verified:** Yes (`LJ-05`, `SUP-01`, `SUP-02`, and `tests/phase-n4-5-remediation.test.ts` in `npm test`, 243/243).
- **Browser verified:** Partial — public `/`, `/auth/support`, and dashboard Message Support link presence verified on `http://localhost:3096`.
- **Authenticated verified:** **BLOCKED** — authenticated support form submission from RN/PN dashboards against `https://explicitbackend.com` requires authorized RN/PN test accounts.
- **Backend verified:** **BLOCKED** (live support ticket submission requires authenticated learner session).
- **Production verified:** Not deployed.
- **Blocked:** Live authenticated Message Support submission on `/dashboards/nclex-rn/vista/support` and `/dashboards/nclex-pn/vista/support`.
- **Not tested:** Live ExplicitBackend support ticket creation.
