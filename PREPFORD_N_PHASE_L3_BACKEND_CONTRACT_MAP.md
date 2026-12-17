# PREPFORD-N — PHASE L.3 BACKEND CONTRACT MAP

**Document:** `PREPFORD_N_PHASE_L3_BACKEND_CONTRACT_MAP.md`  
**Phase:** L.3 — Live .NET Backend Integration, End-to-End Assessment Verification & Platform Release Readiness  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N` (branch `main`, HEAD `4b6f67d`)  

---

## 1. Backend Transport & Reachability Summary

| Check | Target / Source | Observed Result | Classification |
| :--- | :--- | :--- | :--- |
| Active backend selector | `.env.local` (`SKEW_LINE_ACTIVE_BACKEND`) | `dotnet` | Configured |
| Configured `.NET` URL | `.env.local` (`SKEW_LINE_DOTNET_BASE_URL`) | `http://localhost:8000,http://127.0.0.1:8000` | **Config Mismatch / Unreachable** |
| URL parser compatibility | `src/lib/api/api/api.ts` (`getBackendBaseUrl`) | `dotnet` branch does not `.split(",")` unlike `laravel`/`fastapi`; `validateBackendBaseUrl()` rejects comma-joined URLs as malformed | **Contract / Config Mismatch** |
| Local loopback TCP probe | `localhost:8000`, `127.0.0.1:8000` | `TCP_ERROR: ECONNREFUSED` | **Backend Service Unavailable (Local)** |
| Historical `.NET` TCP probe | `2.25.225.178:8008` | `TCP_OPEN (254ms)` | Host Reachable |
| Historical `.NET` HTTP probe | `http://2.25.225.178:8008/` (anonymous) | `200 OK` | Host HTTP Responding |
| Historical `.NET` API probe | `http://2.25.225.178:8008/api/castoline/strata/assessment/assessments/list/absolute?fetchtype=absolute` (anonymous, no site headers) | `400 Bad Request` | **Application-Level Rejection (Missing Headers/Auth)** |
| Production HTTPS policy | `src/lib/config/backendTransport.ts` (`validateBackendBaseUrl`) | Rejects plain `http://` in `NODE_ENV=production` with no insecure fallback | **Production Requires HTTPS .NET Endpoint** |

**Key Conclusion:** No operational HTTPS `.NET` backend or authorized live learner test session is currently connected in `.env.local`. Live `.NET` question delivery, scoring, attempt persistence, and subscription enforcement remain **UNVERIFIED END-TO-END** against a live server.

---

## 2. Assessment & Auth BFF-to-.NET Contract Map

All frontend assessment requests go through Next.js BFF routes under `/api/nexus/strata/assessment/*` (`src/app/api/nexus/strata/assessment/`), which forward to `/api/castoline/strata/assessment/*` on the `.NET` backend using `getBackendBaseUrl()`, `getSiteHeaders()`, and learner session headers (`x-casto-line`, `x-casto-badge`) with `redirect: "manual"`.

| Operation | BFF Endpoint | Backend Endpoint | Method | Auth / Ownership | Request & Response Controls | Live .NET Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Session Verification** | Internal (`verifyLearnerSession`) | `/api/castoline/auth/system/user` | `GET` | Requires `x-casto-line` + `x-casto-badge` | `redirect: "manual"`, rejects 3xx/401/HTML/malformed JSON, derives `learner` & `pathway` server-side | Verified in BFF tests (mocked); **Live .NET Unverified** |
| **List Assessments** | `/api/nexus/strata/assessment/assessment` | `/api/castoline/strata/assessment/assessments/list/{fetchtype}` | `GET` | Catalogue read; mutations require `verifyCatalogueMutationAuthorization` | `fetchtype=absolute` & `distinct` filter to `ALLOWED_ASSESSMENT_GUIDS` / `ALLOWED_ASSESSMENT_IDS` (NCLEX-RN / NCLEX-PN only) | Verified in BFF tests (mocked); **Live .NET Unverified** |
| **Catalogue Mutations (Assessments/Exams/Questions/Sections/Results)** | `/api/nexus/strata/assessment/{resource}` | `/api/castoline/strata/assessment/{resource}/{store\|update\|delete}` | `POST`, `PUT`, `DELETE` | `verifyCatalogueMutationAuthorization` (admin/educator role) | Fails closed on unauthorized callers or invalid payloads | Verified in BFF tests (mocked); **Live .NET Unverified** |
| **List Questions** | `/api/nexus/strata/assessment/question` | `/api/castoline/strata/assessment/questions/list/{fetchtype}` | `GET` | `verifyLearnerSession` (401 if anonymous) | `fetchtype` in `absolute\|distinct\|relative`; `stripClientIdentityParams`; `stripAnswerKeysFromQuestionList` | Verified in BFF tests (mocked); **Live .NET Unverified** |
| **List Sections** | `/api/nexus/strata/assessment/section` | `/api/castoline/strata/assessment/sections/list/{fetchtype}` | `GET` | `verifyLearnerSession` (401 if anonymous) | `fetchtype` in `absolute\|distinct\|relative`; `stripClientIdentityParams`; `stripAnswerKeysFromSectionPayload` | Verified in BFF tests (mocked); **Live .NET Unverified** |
| **Exam Session / Live & DIY Fetch** | `/api/nexus/strata/assessment/exam` | `/api/castoline/strata/assessment/exams/list/{fetchtype}` (`live` -> `list/live`, `diy` -> `list/diy/live`) | `GET` | `verifyLearnerSession` for `live`/`diy`; `matchRecordOwner` + `resolveRecordNclexPathway` (403 on mismatch) | `stripClientIdentityParams`; `stripAnswerKeysFromExamSession(..., { mode, requireServerTutorClaim: true })`; `normalizeExamPayload` | Verified in BFF tests (mocked); **Live .NET Unverified** |
| **DIY Exam Launch** | `/api/nexus/strata/assessment/exam/diy` | `/api/castoline/strata/assessment/exams/diy/learning/store` | `POST` | `verifyLearnerSession` + pathway binding check | `validateNclexPathwayParam`; mode allowlist; question count `1..300`; preserves backend subscription gate | Verified in BFF tests (mocked); **Live .NET Unverified** |
| **Answer & Lifecycle Upserts** | `/api/nexus/strata/assessment/exam/upserts` | `/api/castoline/strata/assessment/exams/upsert/{segment}` (or `/upsert/diy/{segment}`) | `POST` | `verifyLearnerSession` | `ACTION_GROUP_TO_SEGMENT` allowlist; `validateUpsertPayloadIntegrity` rejects forged score/identity fields (top-level & nested) and enforces strict SATA counts | Verified in BFF tests (mocked); **Live .NET Unverified** |
| **Assessment Results** | `/api/nexus/strata/assessment/result` | `/api/castoline/strata/assessment/exams/results/list/{fetchtype}` | `GET` | `verifyLearnerSession` + `filterResultPayload` (`matchRecordOwner` + `filterRecordsByLearnerPathway`) | Strips `pathway` & client identity params; reconciles `totalUsers`/`totalResults`/`totalItems` | Verified in BFF tests (mocked); **Live .NET Unverified** |

---

## 3. Known Backend Dependencies & Gaps

1. **Live HTTPS `.NET` Backend & Test Credentials:** Required to verify live RN/PN question delivery, server-authoritative scoring, attempt persistence, and backend subscription enforcement (F-02).
2. **`SKEW_LINE_DOTNET_BASE_URL` Format:** `.env.local` uses a comma-separated value (`http://localhost:8000,http://127.0.0.1:8000`), which `getBackendBaseUrl()` does not split for `dotnet`. Production must use a single `https://` URL.
3. **Anonymous Public Question Endpoint:** Does not exist in the `.NET`/Strata backend. Public question discoverability remains intentionally limited to curated samples on `/nclex-rn` and `/nclex-pn`.
