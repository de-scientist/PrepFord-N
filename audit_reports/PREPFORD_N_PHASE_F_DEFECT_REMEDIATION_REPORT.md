# PREPFORD-N — PHASE F DEFECT REMEDIATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Date:** 2026-12-01

---

## 1. Remediated Defects Register

| ID | Severity | Title | Root Cause | Files Modified | Regression Test | Status |
|---|---|---|---|---|---|---|
| **DEF-F-01** | **Critical** | Unauthenticated / Cross-User Account Destruction (`POST /api/auth/account/destroy`) | Route forwarded destructive account-deletion payloads with `x-site-key` without verifying an active session or confirming that target `guidId`/`email` matched the authenticated learner. | `src/app/api/auth/account/destroy/route.ts` | `Phase F (DEF-F-01)` in `tests/phase-f-hardening.test.ts` (401 unauth, 403 cross-user) | **REMEDIATED** |
| **DEF-F-02** | **High** | Raw Body/Response Logging & Missing `redirect: "manual"` on Auth Support Routes | `auth/support/{account,email,message,phone,social}` logged raw request/response payloads (including recovery codes and PII) and followed upstream 3xx redirects automatically. | `src/app/api/auth/support/{account,email,message,phone,social}/route.ts` | `Phase F (DEF-F-02)` in `tests/phase-f-hardening.test.ts` | **REMEDIATED** |
| **DEF-F-03** | **High** | Missing Admin Authorization on Control & License Routes | `users/controls/session`, `users/controls/registration/{control,option}`, `system/license`, and `system/privilege` lacked `verifyCatalogueMutationAuthorization` checks on privileged mutations. | `src/app/api/users/controls/session/route.ts`, `src/app/api/users/controls/registration/{control,option}/route.ts`, `src/app/api/system/{license,privilege}/route.ts` | `Phase F (DEF-F-03)` in `tests/phase-f-hardening.test.ts` (401 unauth, 403 learner) | **REMEDIATED** |
| **DEF-F-04** | **High** | Unauthenticated Exam Upserts & Raw Answer Logging (`POST /api/nexus/strata/assessment/exam/upserts`) | Route forwarded exam answer submissions without `verifyLearnerSession` and logged raw answer payloads. | `src/app/api/nexus/strata/assessment/exam/upserts/route.ts` | `Phase F (DEF-F-04)` in `tests/phase-f-hardening.test.ts` (401 unauth) | **REMEDIATED** |
| **DEF-F-05** | **Medium** | Duplicate Nested `<main>` Landmarks on Learner Dashboard Views | `LearnerDashboardView`, `StudyHubView`, and `FlashcardsView` rendered `<main>` elements inside the dashboard layout's existing `<main>` landmark, violating WCAG single-main-landmark rules. | `src/components/dashboards/learner/{LearnerDashboardView,StudyHubView,FlashcardsView}.tsx` | `Phase F (DEF-F-05)` + Playwright `RESP-375..1920` (`mainCount === 1`) | **REMEDIATED** |
| **DEF-F-06** | **Critical** | Unauthenticated Developer Seed Endpoint (`POST /api/users/seed`) | Route forwarded `POST /api/castoline/system/user/developer/seed` with server tenant `x-site-key` without authentication or admin authorization, omitted `redirect: "manual"`, and logged raw `err` objects. | `src/app/api/users/seed/route.ts` | `Phase F (DEF-F-06)` in `tests/phase-f-hardening.test.ts` (401 unauth, 403 learner) | **REMEDIATED** |
| **DEF-F-07** | **High** | Unauthenticated Strata Institution & Main Mutations + Raw Body/Response Logging (9 Routes) | Six `strata/institution/*` routes (`cohort`, `department`, `division`, `institution`, `school`, `strataclass`) and three `strata/main/*` routes (`category`, `domain`, `subcategory`) lacked `verifyCatalogueMutationAuthorization` on `POST`/`PUT`/`DELETE`, logged raw `Request Body` & `Backend Response Body`, and omitted `redirect: "manual"`. | `src/app/api/nexus/strata/institution/{cohort,department,division,institution,school,strataclass}/route.ts`, `src/app/api/nexus/strata/main/{category,domain,subcategory}/route.ts` | `Phase F (DEF-F-07)` & `Phase F (DEF-F-08)` in `tests/phase-f-hardening.test.ts` | **REMEDIATED** |
| **DEF-F-08** | **Medium** | Residual Raw Backend Response Body Logging in 7 Phase C Catalogue Routes | `assessment/{question,section}` and `learning/{concept,fact,lesson,topic,unit}` still contained `console.log("📌 Backend Response Body : ", responseBody)`, leaking exam questions/content into server stdout, and omitted `redirect: "manual"`. | `src/app/api/nexus/strata/assessment/{question,section}/route.ts`, `src/app/api/nexus/strata/learning/{concept,fact,lesson,topic,unit}/route.ts` | `Phase F (DEF-F-08)` full-tree API log scan in `tests/phase-f-hardening.test.ts` | **REMEDIATED** |
| **DEF-F-09** | **Medium** | Modal Focus Management & Restoration Missing in `DocumentViewerModal` | Opening `DocumentViewerModal` did not move keyboard focus into the dialog, and closing it did not restore focus to the previously focused trigger element. | `src/components/dashboards/learner/DocumentViewerModal.tsx` | `Phase F (DEF-F-09)` in `tests/phase-f-hardening.test.ts` | **REMEDIATED** |

---

## 2. Remaining Local Application Defects

- **Critical:** `0`
- **High:** `0`
- **Medium:** `0`
- **Low / Architectural Trade-Off (Documented from Phase D):** `skew_blanc_session_line` and `skew_blanc_session_badge` remain non-`HttpOnly` browser cookies because `renderSystemSessionHeaders()` reads `document.cookie` to attach custom headers. Mitigated by `SameSite=Strict`, `Secure` in production, and clickjacking headers; deferred to a dedicated future architectural phase.
