# PREPFORD-N — LEARNER JOURNEY IMPLEMENTATION REPORT

**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Authoritative Catalogue:** `routes(1).json` (930 routes, 70 controller groups)

---

## 1. Phase-by-Phase Implementation Status

| Phase | Domain | Implementation & Remediation Summary | Status |
|---|---|---|---|
| **Phase 0** | Baseline & Route Audit | Parsed all 930 routes and 70 controller groups; created `PREPFORD_N_COMPLETE_BACKEND_ROUTE_INTEGRATION_MATRIX.md`. | **Completed** |
| **Phase 1** | Transport & Contract Foundation | Verified `https://explicitbackend.com/` (Kestrel) and `.env.local` single HTTPS URL; confirmed `x-site-*` enforcement. | **Verified** |
| **Phase 2 / A & B** | Account, Auth & Identity | Fixed `/api/auth/session`, `verifyLearnerSession`, and `verifyCatalogueMutationAuthorization` from non-existent `/api/castoline/auth/system/user` (302) to `/api/castoline/system/user/list/current` (401 auth-gated); normalized `.NET` `{ success, data }` envelope into `logged_in`; aligned `/api/auth/recovery/password` and `/api/auth/recovery/social` to `/api/castoline/strata/support/{password\|social}/{store\|update\|delete}`. | **Implemented & Tested (Mocked); Live Auth Pending Creds** |
| **Phase 3 / C** | Subscriptions & Entitlements | Preserved package/item BFF routes (`/api/nexus/dominion/subscription/*`), 11-point pre-checkout disclosure, and server-side checks. Live package & item list endpoints verified `200 OK`. No learner checkout initiation route exists in `routes(1).json`. | **Partially Integrated (Read Verified; Checkout Backend Dependency)** |
| **Phase 4 / D** | Learning & Curriculum | Fixed `/api/nexus/strata/content/document` and `/api/nexus/strata/content/cognition` from non-existent `/api/castoline/strata/{document\|cognition}` (302) to `/api/castoline/nexus/contents/*` (200 OK live). Preserved RN (`programId=9`) and PN (`programId=6`) isolation. | **Implemented & Tested** |
| **Phase 5 / E** | PrepFord AI | Preserved server-only `GeminiAiProvider`, exam-mode answer secrecy, pathway isolation, and explicit action approval. | **Preserved & Tested** |
| **Phase 6 / F & G** | Assessments, Exam Engine & Results | Fixed `POST /api/nexus/strata/assessment/exam` from `/exams/store` to `/exams/assessment/store`; preserved `exam/upserts`, `exam/diy`, `result`, answer-key stripping, SATA validation, and first-10 free Exam Mode limit. **F-02 remains OPEN** pending live authenticated RN/PN exam verification. | **Partially Integrated (F-02 OPEN)** |
| **Phase 7 / H & I** | Communities & Support | Hardened `/api/auth/support/message` with `verifyLearnerSession`, strict `fetchtype` (`current\|distinct\|relative`), and `405` on unsupported `DELETE`. Updated `/api/community` to disclose `CastoLineSystemForum` (`/api/castoline/users/forum/*`) while preserving read-only safeguards until DTOs are verified. | **Implemented & Tested** |

---

## 2. Preserved Architecture & Business Rules

- All backend requests remain behind Next.js BFF routes (`src/app/api/*`); `x-site-key`, `x-casto-line`, and `x-casto-badge` are never exposed to browser JS.
- RN (`programId = 9`) and PN (`programId = 6`) isolation, 10-question free Exam Mode limit, 10-interaction shared community allowance (reports excluded), and Gemini server-only AI remain intact.
- No mock data fallback or local-only persistence is misrepresented as live backend persistence.
