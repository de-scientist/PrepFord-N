# PREPFORD-N — BACKEND CONTRACT VERIFICATION REPORT

**Authoritative Route Catalogue:** `routes(1).json` (930 routes, 70 controller groups)  
**Target Backend Host:** `https://explicitbackend.com/` (HTTPS / Kestrel)  
**Verification Scope:** Read-only live transport probes, catalogue cross-referencing, and BFF contract alignment (no destructive mutations or fabricated payloads).

---

## 1. Transport & Host Verification

| Check | Target / Source | Observed Result | Status |
|---|---|---|---|
| Base URL Configuration | `.env.local` (`SKEW_LINE_DOTNET_BASE_URL`) | Single `https://` URL (`hasComma: false`, `startsWithHttps: true`, `partsCount: 1`) | **Verified** |
| HTTPS & TLS Reachability | `https://explicitbackend.com/` | `200 OK` (`text/html; charset=utf-8`, `Server: Kestrel`) | **Verified** |
| OpenAPI / Swagger | `/swagger/v1/swagger.json`, `/swagger/index.html`, `/openapi/v1.json` | `302` -> `/web/restoration/lost` | **Unavailable** |
| Site Header Enforcement | `/api/castoline/*` without `x-site-*` headers | `400 {"error":"Missing site headers"}` | **Verified** |

---

## 2. Live Read-Only Endpoint Probes (with `x-site-*` Headers)

| Endpoint | HTTP Status | Observed Response Summary | Classification |
|---|---:|---|---|
| `GET /api/castoline/system/user/list/current` | `401` | `{"error":"Missing Casto authentication headers"}` | **Live-Backend Verified (Auth Gate)** |
| `GET /api/castoline/auth/system/user` *(legacy)* | `302` | Redirects to `/web/restoration/lost` | **Non-Existent (Fixed in BFF)** |
| `GET /api/castoline/nexus/subscription/packages/list/absolute?fetchtype=absolute` | `200` | `{"success":true,"message":"Absolute Subscription Packages Fetched Successfully ⚓","data":{"items":[...]}}` | **Live-Backend Verified** |
| `GET /api/castoline/nexus/subscription/packages/list/distinct?fetchtype=distinct&parentName=NCLEX_RN&parentTableName=program` | `200` | `{"success":true,"message":"Distinct Subscription Packages Fetched Successfully ⚓","data":{"items":[...]}}` | **Live-Backend Verified** |
| `GET /api/castoline/nexus/subscription/items/list/absolute?fetchtype=absolute` | `200` | `{"success":true,"message":"Absolute Subscription Items Fetched Successfully ⚓","data":{"items":[...]}}` | **Live-Backend Verified** |
| `GET /api/castoline/strata/learning/programs/list/absolute?fetchtype=absolute` | `200` | `{"success":true,"message":"Absolute Programs Fetched Successfully ⚓","data":{"items":[...]}}` | **Live-Backend Verified** |
| `GET /api/castoline/strata/learning/subjects/list/absolute?fetchtype=absolute` | `200` | `{"success":true,"message":"Absolute Subjects Fetched Successfully ⚓","data":{"items":[...]}}` | **Live-Backend Verified** |
| `GET /api/castoline/nexus/contents/list/absolute?fetchtype=absolute` | `200` | `{"success":true,"data":{"items":[],...}}` | **Live-Backend Verified** |
| `GET /api/castoline/strata/document/list/absolute` *(legacy)* | `302` | Redirects to `/web/restoration/lost` | **Non-Existent (Fixed in BFF)** |
| `GET /api/castoline/strata/cognition/list/absolute` *(legacy)* | `302` | Redirects to `/web/restoration/lost` | **Non-Existent (Fixed in BFF)** |
| `GET /api/castoline/strata/assessment/assessments/list/distinct?fetchtype=distinct&identifier=1068be22-8f41-444e-b794-d504752a1018` | `200` | `{"success":true,"message":"Distinct Assessments Fetched Successfully ⚓","data":{"items":[]}}` | **Live-Backend Verified** |
| `GET /api/castoline/strata/assessment/exams/list/absolute?fetchtype=absolute` | `200` | `{"success":true,"message":"Absolute Exams Fetched Successfully ⚓","data":{"items":[...]}}` | **Live-Backend Verified** |
| `GET /api/castoline/strata/assessment/sections/list/absolute?fetchtype=absolute` | `200` | `{"success":true,"message":"Absolute Sections Fetched Successfully ⚓","data":{"items":[...]}}` | **Live-Backend Verified** |
| `GET /api/castoline/strata/assessment/questions/list/absolute?fetchtype=absolute` | `200` | `{"success":true,"message":"Absolute Questions Fetched Successfully ⚓","data":{"items":[...]}}` | **Live-Backend Verified** |
| `GET /api/castoline/strata/assessment/exams/list/live?fetchtype=live` | `400` | `{"success":false,"message":"Exam Identifier is Required ⚓"}` | **Live-Backend Verified (Param Gate)** |
| `GET /api/castoline/strata/assessment/exams/list/diy/live?fetchtype=diy` | `400` | `{"success":false,"message":"Exam Identifier is Required ⚓"}` | **Live-Backend Verified (Param Gate)** |
| `GET /api/castoline/strata/assessment/exams/results/list/current?fetchtype=current` | `500` | Empty body when anonymous (BFF blocks anonymous callers with `401`) | **Contract Incomplete (Requires Live Auth)** |
| `GET /api/castoline/users/forum/spaces` | `401` | `{"success":false,"message":"Sign in required ⚓","data":null}` | **Live-Backend Verified (Auth Gate)** |
| `GET /api/castoline/strata/support/message/list/current` | `400` | `{"success":false,"message":"Fetch Type is Required ⚓"}` | **Live-Backend Verified (Param Gate)** |

---

## 3. Contract Gaps & Unverified Authenticated Flows

1. **Authenticated Learner Session (`x-casto-line` / `x-casto-badge`):** No authorized RN or PN test account credentials are available in the workspace environment; therefore authenticated DTOs for registration, login, live exam attempt creation, answer submission, scoring, results retrieval, support messaging, and `CastoLineSystemForum` remain `CONTRACT_INCOMPLETE` / `CONTRACT_UNVERIFIED` against live data.
2. **Checkout Initiation:** `routes(1).json` contains `CastoLineSystemSubscription` package/item listing and payment webhooks (`intasend`, `paypal`, `paystack`, `stripe`), but no learner-facing checkout initiation route.
3. **F-02 Status:** **OPEN** until authenticated live RN & PN exam delivery, attempt persistence, timing, scoring, and results retrieval are verified with authorized test accounts.
