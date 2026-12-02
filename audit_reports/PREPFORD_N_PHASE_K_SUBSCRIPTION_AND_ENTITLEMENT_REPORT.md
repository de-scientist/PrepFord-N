# PREPFORD-N — PHASE K: SUBSCRIPTION, ENTITLEMENT & ADMINISTRATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Canonical Backend:** `https://explicitbackend.com`
- **Verification Date (UTC):** `2026-12-02`
- **Payment Safety:** Zero real payment transactions were initiated during development verification.

---

## 1. Public Plan Discovery vs Protected Learner Entitlements

| Surface | BFF Endpoint | Auth Policy | Verified Behavior |
|---|---|---|---|
| **Public Plan Discovery** (`/pages/subscriptions`, `/nclex-rn`, `/nclex-pn`) | `GET /api/nexus/dominion/subscription/item` | Public read, filtered to `NCLEX_RN` & `NCLEX_PN` | Live HTTPS fetch returns 3 RN plans and 3 PN plans; non-NCLEX plans excluded; 11-point pre-checkout commercial disclosure & explicit opt-in preserved. |
| **Learner Packages & Status** (`/dashboards/nclex-{rn,pn}/vista/subscriptions/packages`, `LearnerDashboardView`) | `GET /api/nexus/dominion/subscription/package` | `verifyLearnerSession(req)` + pathway binding + `stripClientIdentityParams()` | Unauthenticated callers receive `401`; cross-learner records and `systemUsers` are pruned fail-closed; expired vs active status displayed accurately. |
| **Checkout Initiation** | `POST /api/nexus/dominion/subscription/package` | `verifyLearnerSession(req)` | Enforces verified session and server-side entitlement creation; no client-side entitlement bypass. |
| **Gated Exam / Resource Access (`402` / `403`)** | `/api/nexus/strata/assessment/exam`, `/api/nexus/strata/assessment/exam/diy` | Server-enforced | `normalizeApiError()` maps `402` (`requiresSubscription: true`) and `403` into clear learner messages; `resolveSafeReturnPath()` preserves return navigation after login/upgrade. |

---

## 2. Administration & RBAC Audit (Phase K-11)

| Admin Capability | BFF Routes | Authorization Enforcement | Frontend Status |
|---|---|---|---|
| **User Directory & Session Controls** | `/api/users/user`, `/api/users/controls/*`, `/api/users/seed` | `verifyCatalogueMutationAuthorization()` (admin-only); `fetchtype=current` learner-only | Backend-authoritative; ordinary learners cannot enumerate users or mutate controls. |
| **Programme / Course / Subject / Assessment / Exam CRUD** | `/api/nexus/strata/learning/*`, `/api/nexus/strata/assessment/*`, `/api/nexus/strata/institution/*`, `/api/nexus/strata/main/*` | `verifyCatalogueMutationAuthorization()` on all `POST`/`PUT`/`DELETE` | Preserved; RN/PN allowlist enforced on reads and writes. |
| **Study Notes / Document Management** | `/api/nexus/strata/content/document` | Admin-gated mutations; learner-gated pathway-isolated `GET` | Preserved; legacy backend IP media URLs sanitized to `/api/media/*`. |
| **Subscription Plan CRUD** | `/api/nexus/dominion/subscription/{item,package}` | Admin-gated `POST`/`PUT`/`DELETE` on items; admin-gated `PUT`/`DELETE` on packages | Preserved; public read remains isolated from admin mutations. |
| **System Roles, Privileges, License & Backends** | `/api/system/{role,privilege,license,backends}` | Admin-gated; `/api/system/backends` returns non-sensitive status only | Preserved; zero raw backend URLs or IPs disclosed. |
| **CAT Adaptive Engine** | *(No hosted IRT/theta backend contract)* | N/A | Honest `Backend Pending` state preserved; no fabricated CAT scoring. |
