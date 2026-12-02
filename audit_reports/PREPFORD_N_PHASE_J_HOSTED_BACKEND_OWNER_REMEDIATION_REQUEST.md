# PREPFORD-N — PHASE J: HOSTED BACKEND OWNER REMEDIATION REQUEST

- **Requesting Team:** PrepFord-N Application Engineering
- **Target System:** Hosted Castoline .NET Backend (`https://explicitbackend.com`, Kestrel behind Caddy)
- **Request Date (UTC):** `2026-12-02`
- **Priority:** **CRITICAL / RELEASE-BLOCKING (`G-07`, `G-08`, `G-12`)**
- **Access Boundary Note:** The PrepFord-N application team does **not** have source-code or infrastructure access to the hosted .NET backend. PrepFord-N has hardened its own BFF boundary in Phase J, but **both sides of the boundary must be secured**. The hosted backend must not rely on PrepFord-N's BFF as its sole authorization control.

---

## 1. Summary of Security Findings Requiring Backend Remediation

During Phase I Correction read-only HTTPS contract verification against `https://explicitbackend.com`, two read endpoints returned `HTTP 200` with learner-associated payloads when invoked with site/tenant headers (`x-site-key`, `x-site-domain`, `x-site-name`) alone — **without** learner session headers (`x-casto-line`, `x-casto-badge`):

1. `GET /api/castoline/strata/assessment/exams/results/list/absolute?fetchtype=absolute` (`>300 KB` JSON payload)
2. `GET /api/castoline/nexus/subscription/packages/list/absolute?fetchtype=absolute` (learner subscription package records)

*(Zero learner PII or real learner records were persisted in any PrepFord-N report or artifact.)*

---

## 2. Required Backend Remediations

### 2.1 Assessment Results Endpoint (`/api/castoline/strata/assessment/exams/results/*`)

1. **Confirm Intended Access Model:** Confirm whether anonymous tenant-only access to `/list/absolute` (or any `/results/list/*` variant) is intended. Based on `DynamicStrataUserExamResultResponseDto` (`users[]` containing `userId`, `userGuidId`, `userName`, `email`, scores, answers), these records are **sensitive learner-specific data** and must not be anonymously readable.
2. **Require Authenticated Server-Side Identity:** Require valid learner session credentials (`x-casto-line`, `x-casto-badge`) on all `/api/castoline/strata/assessment/exams/results/*` endpoints.
3. **Enforce Learner Ownership & Pathway Authorization at the Backend:**
   - Scope learner queries strictly to the authenticated session's `userId`/`userGuidId` and authorized NCLEX pathway (`NCLEX_RN` vs `NCLEX_PN`).
   - Restrict cross-user `/list/absolute` aggregation strictly to verified administrator roles (never ordinary learners or anonymous callers).
4. **Reject Client-Supplied Identity Overrides:** Ensure query parameters or body fields (`userId`, `userGuidId`, `learnerId`, `email`, `userName`) cannot override server-verified session identity.
5. **Return Standard HTTP Auth Statuses:** Return `401 Unauthorized` for missing/invalid/expired sessions and `403 Forbidden` for cross-learner or unauthorized role/pathway access (rather than `200 OK` or HTML redirects where API JSON is expected).
6. **Add Backend Automated Authorization Tests:** Add server-side unit/integration tests verifying anonymous rejection (`401`), invalid session rejection (`401`), cross-learner isolation (`403` / empty), and RN/PN pathway isolation.

### 2.2 Subscription Packages Endpoint (`/api/castoline/nexus/subscription/packages/*`)

1. **Confirm Public vs Protected Classification:**
   - PrepFord-N treats `/api/castoline/nexus/subscription/items/*` as the **public** subscription plan/pricing catalogue.
   - PrepFord-N treats `/api/castoline/nexus/subscription/packages/*` (`DynamicSubscriptionPackageResponseDto` containing `userSubscriptions`, `systemUsers` with `email`/`phoneNumber`, and payment provider records such as `stripeSubscriptions` and `mPesaSubscriptions`) as **protected learner-specific data**.
2. **Enforce Backend Authorization on Protected Package Data:**
   - Require verified learner session authentication on `/subscription/packages/list/*` and `/subscription/packages/store`.
   - Scope learner reads strictly to packages owned by the authenticated learner, and never return other learners' `systemUsers` or payment provider records.
   - Restrict global `/list/absolute` and `PUT`/`DELETE` mutations strictly to verified administrator roles.
3. **If Any Package Field Is Intended to Be Public:** Explicitly document the exact permitted anonymous response fields and strip all `systemUsers`, `userSubscriptions`, and payment provider customer/receipt records from any public projection.

### 2.3 Adjacent Backend Read Endpoints Recommended for Simultaneous Review

- `GET /api/castoline/system/user/list/absolute|distinct|relative|current` (verify strict learner-self vs admin-only enforcement).
- `GET /api/castoline/strata/assessment/exams/list/live` and `/list/diy/live` (verify learner session & subscription entitlement enforcement).
- `GET /api/castoline/strata/assessment/questions/list/*` and `/sections/list/*` (confirm whether raw question bank reads require learner session / subscription entitlement).
- `GET /api/castoline/strata/seek/history` (verify learner session scoping).

---

## 3. Required Backend Owner Evidence & Attestation Package

Before PrepFord-N can advance `G-07`, `G-08`, or `G-12`, the Backend Owner must supply:

| # | Required Deliverable | Status |
|---|---|---|
| 1 | Written authorization design for `/assessment/exams/results/*` and `/subscription/packages/*` | **PENDING (Backend Owner)** |
| 2 | Formal public vs authenticated resource classification confirmation (including `/subscription/items/*` vs `/subscription/packages/*`) | **PENDING (Backend Owner)** |
| 3 | Named Remediation Owner | **PENDING (Backend Owner)** |
| 4 | Target Completion Date | **PENDING (Backend Owner)** |
| 5 | Non-production verification evidence (HTTP `401`/`403` for anonymous & cross-learner requests; `200` for valid self-scoped requests; zero PII in evidence logs) | **PENDING (Backend Owner)** |
| 6 | Security Lead review & sign-off outcome | **PENDING (Security Lead)** |

**Attestation Note:** PrepFord-N explicitly does **not** claim the hosted backend has been remediated. Independent non-production verification is required once the Backend Owner completes remediation and supplies approved non-production QA credentials.
