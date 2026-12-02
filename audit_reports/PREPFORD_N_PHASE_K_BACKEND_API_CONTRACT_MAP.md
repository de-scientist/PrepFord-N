# PREPFORD-N — PHASE K: BACKEND API CONTRACT MAP

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Canonical Hosted Backend:** `https://explicitbackend.com` (ASP.NET Core / Kestrel behind Caddy HTTPS)
- **Architecture:** `Frontend -> Next.js BFF (/api/*) -> Hosted ASP.NET Core (/api/castoline/*) -> PostgreSQL`
- **Verification Date (UTC):** `2026-12-02`

---

## 1. Critical Route Resolution Finding (`/api/castoline/auth/*` vs `/api/v1/auth`)

Direct non-destructive HTTPS probes against `https://explicitbackend.com` resolved the authentication route question conclusively:

| Probed Backend Path | Method | Observed HTTP Status | Location / Result | Interpretation |
|---|---|---|---|---|
| `/health` | `GET` | `200 OK` | `"healthy"` | Hosted ASP.NET Core backend is live over HTTPS. |
| `/api/castoline/auth/login` | `OPTIONS` | `405 Method Not Allowed` | *(none)* | **Authoritative live POST login controller route.** |
| `/api/castoline/auth/register` | `OPTIONS` | `405 Method Not Allowed` | *(none)* | **Authoritative live POST register controller route.** |
| `/api/castoline/auth/system/user` | `GET` (unauth) | `302 Found` | `/web/restoration/lost?path=%2Fapi%2Fcastoline%2Fauth%2Fsystem%2Fuser` | **Authoritative session check route** (handled fail-closed by `/api/auth/session`). |
| `/api/v1/auth/login` | `OPTIONS` | `302 Found` | `/web/restoration/lost?path=%2Fapi%2Fv1%2Fauth%2Flogin` | Not mounted on hosted backend (unknown route fallback). |
| `/api/v1/auth/register` | `OPTIONS` | `302 Found` | `/web/restoration/lost?path=%2Fapi%2Fv1%2Fauth%2Fregister` | Not mounted on hosted backend (unknown route fallback). |
| `/api/v1/auth` | `OPTIONS` | `302 Found` | `/web/restoration/lost?path=%2Fapi%2Fv1%2Fauth` | Not mounted on hosted backend (unknown route fallback). |

**Conclusion:** PrepFord-N's Next.js BFF routes (`/api/auth/login`, `/api/auth/register`, `/api/auth/session`, `/api/auth/logout`) **already target the verified live ASP.NET Core routes (`/api/castoline/auth/*`)**. Changing them to `/api/v1/auth` would break authentication.

---

## 2. Complete Frontend -> BFF -> Backend Contract Matrix

| Domain | Frontend Caller / Hook | Next.js BFF Route | Hosted Backend Route (`https://explicitbackend.com`) | Auth & Isolation Enforcement |
|---|---|---|---|---|
| **Health** | Ops / Connectivity check | N/A (server-side) | `GET /health` | Public (`200 "healthy"`). |
| **Login** | `loginService.ts` -> `/auth/login` | `POST /api/auth/login` | `POST /api/castoline/auth/login` | Tenant headers (`getSiteHeaders()`), `redirect: "manual"`, returns `casto_line` & `casto_badge`. |
| **Register** | `registerService.ts` -> `/auth/register` | `POST /api/auth/register` | `POST /api/castoline/auth/register` | Tenant headers, `redirect: "manual"`, returns validation or creation status. |
| **Session** | `sessionService.ts` -> `useCurrentSystemUser` | `GET /api/auth/session` | `GET /api/castoline/auth/system/user` | Forwards `x-casto-line` / `x-casto-badge`; `3xx/401/403 -> { logged_in: false }`. |
| **Logout** | `logoutService.ts` | `POST /api/auth/logout` | `POST /api/castoline/auth/logout/sessions/{distinct\|relative}` | Forwards session headers & cookie; `redirect: "manual"`. |
| **Recovery / Support / Destroy** | `supportService.ts`, `destroyService.ts` | `/api/auth/recovery/*`, `/api/auth/support/*`, `/api/auth/account/destroy` | `/api/castoline/auth/*` | `destroy` enforces `verifyLearnerSession` + ownership; `redirect: "manual"`. |
| **Programs** | `useRelativeStrataPrograms` | `GET /api/nexus/strata/learning/program` | `GET /api/castoline/strata/learning/programs/list/{absolute\|relative\|distinct}` | Public read; BFF filters strictly to `NCLEX_RN` & `NCLEX_PN`; admin-gated writes. |
| **Courses / Subjects / Units / Lessons** | `useDistinctStrataCourses`, `useDistinctStrataSubjects` | `GET /api/nexus/strata/learning/{course\|subject\|unit\|lesson}` | `GET /api/castoline/strata/learning/{courses\|subjects\|units\|lessons}/list/*` | Public read scoped to NCLEX pathways; admin-gated writes. |
| **Assessments** | `useDistinctStrataAssessments` | `GET /api/nexus/strata/assessment/assessment` | `GET /api/castoline/strata/assessment/assessments/list/*` | Public read strictly filtered to RN/PN assessment GUIDs; admin-gated writes. |
| **Exams (Catalogue & Live)** | `useNominalStrataExams`, `useDistinctStrataExams`, Live Exam Engine | `GET /api/nexus/strata/assessment/exam` | `GET /api/castoline/strata/assessment/exams/list/*` | Catalogue (`distinct`/`absolute`/`nominal`) public; `live` & `diy` require `verifyLearnerSession`. |
| **DIY Exam Creation** | `diyExamCreation.tsx` | `POST /api/nexus/strata/assessment/exam/diy` | `POST /api/castoline/strata/assessment/exams/diy` | Requires `verifyLearnerSession`, pathway check, question-count bounds, backend entitlement check. |
| **Exam Answer Upserts / Submit** | Live Exam Engine | `POST/PUT /api/nexus/strata/assessment/exam/upserts` | `/api/castoline/strata/assessment/exams/upserts` | Requires `verifyLearnerSession`; never logs answer payloads. |
| **Assessment Results** | `useRelativeStrataAssessmentResults` | `GET /api/nexus/strata/assessment/result` | `GET /api/castoline/strata/assessment/exams/results/list/*` | Requires `verifyLearnerSession`, strips client identity params, filters `users[]` & records to verified learner + pathway. |
| **Study Documents** | `StudyHubView.tsx` | `GET /api/nexus/strata/content/document` | `GET /api/castoline/strata/content/documents/list/*` | Requires `verifyLearnerSession`, pathway isolation, sanitizes raw backend IP URLs to `/api/media/*`. |
| **Media Proxy** | `DocumentViewerModal.tsx` | `GET /api/media/[...path]` | `GET https://explicitbackend.com/{path}` | Rejects path traversal & protocol injection; proxies media over HTTPS. |
| **Flashcards (SM-2)** | `FlashcardsView.tsx` | `GET/POST /api/learner/flashcards` | *(No hosted persistence endpoint)* | Requires `verifyLearnerSession` & pathway check; `POST` returns honest `HTTP 501` (`In-Session SM-2 Mode`). |
| **Public Subscription Plans** | `SubscriptionItem.tsx`, `/pages/subscriptions` | `GET /api/nexus/dominion/subscription/item` | `GET /api/castoline/nexus/subscription/items/list/distinct` | Public read for `NCLEX_RN` & `NCLEX_PN` plans; admin-gated writes. |
| **Learner Subscription Packages** | `useDiscreteDominionSubscriptionPackages` | `GET/POST /api/nexus/dominion/subscription/package` | `/api/castoline/nexus/subscription/packages/*` | `GET`/`POST` require `verifyLearnerSession`, pathway binding, identity stripping & learner-only pruning; `PUT`/`DELETE` admin-gated. |
| **User Profile & Directory** | `useCurrentSystemUser` | `GET /api/users/user` | `/api/castoline/users/user/*` | `fetchtype=current` requires `verifyLearnerSession`; directory/mutations require admin authorization. |
| **System / Admin Controls** | Admin / System views | `/api/system/{backends,license,privilege,role}`, `/api/users/{controls,seed}` | `/api/castoline/system/*`, `/api/castoline/users/*` | Admin-gated; `/api/system/backends` never exposes raw backend URLs or IPs. |

---

## 3. Documented Backend Dependencies (Non-Invented)

| Capability | Status | Frontend Behavior |
|---|---|---|
| **SM-2 Flashcard Cross-Device Persistence** | Not exposed on hosted backend (`/api/castoline/strata/study/flashcards/review` returns `302` restoration redirect) | Honest `HTTP 501` + `In-Session SM-2 Mode` banner; zero fabricated persistence. |
| **CAT IRT Adaptive Engine (`G-10`)** | No hosted IRT/theta endpoint | Honest `Backend Pending` state; no simulated adaptive scoring. |
| **Backend-Level Auth on `packages/list/absolute` & `results/list/absolute`** | Mitigated in PrepFord-N BFF (Phase J); upstream backend hardening tracked with Backend Owner | BFF enforces `verifyLearnerSession`, strips client identity overrides, and filters records strictly to the verified learner. |
