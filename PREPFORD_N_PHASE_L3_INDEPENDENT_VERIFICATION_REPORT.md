# PREPFORD-N — PHASE L.3 INDEPENDENT VERIFICATION REPORT

**Document:** `PREPFORD_N_PHASE_L3_INDEPENDENT_VERIFICATION_REPORT.md`  
**Phase:** L.3 — Independent Security & Integration Verification  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N` (`main` @ `4b6f67d`, with uncommitted L.2 / L.2.1 / PREform / SEO work)  

---

## 1. Verification Methodology

An independent code, configuration, network-reachability, dependency-audit, and automated-test verification pass was performed without modifying security boundaries, without substituting `DEV_QUESTIONS` or simulated providers, and without treating mocked BFF unit tests as proof of live `.NET` backend authority.

---

## 2. Findings

### L3-F01 — Live .NET Backend Assessment Lifecycle Unverified (F-02 Remains OPEN)
- **Severity:** Critical (Release Gate Blocker for F-02 Closure)
- **Evidence:**
  - `.env.local` sets `SKEW_LINE_ACTIVE_BACKEND=dotnet` and `SKEW_LINE_DOTNET_BASE_URL=http://localhost:8000,http://127.0.0.1:8000`.
  - TCP probes to `localhost:8000` and `127.0.0.1:8000` failed with `ECONNREFUSED`.
  - TCP probe to historical host `2.25.225.178:8008` succeeded (`TCP_OPEN 254ms`), `GET /` returned `200 OK`, and anonymous `GET /api/castoline/strata/assessment/assessments/list/absolute?fetchtype=absolute` (without system/session headers) returned `400 Bad Request`.
  - `validateBackendBaseUrl()` (`src/lib/config/backendTransport.ts`) strictly rejects plain `http://` in `NODE_ENV=production`.
- **Impact:** Live RN/PN question delivery, server-authoritative `.NET` scoring, attempt persistence across sessions, and backend subscription enforcement cannot be verified end-to-end.
- **Remediation:** Provision an approved HTTPS `.NET` endpoint in `SKEW_LINE_DOTNET_BASE_URL` with authorized RN and PN test learner accounts (eligible, ineligible, expired, cross-pathway) and execute the live Phase L.3 E2E suite.
- **Verification Result:** **OPEN** (F-02 cannot be closed).

### L3-F02 — `getBackendBaseUrl()` Does Not Split Comma-Separated `SKEW_LINE_DOTNET_BASE_URL`
- **Severity:** Medium (Configuration / Transport)
- **Affected File:** `src/lib/api/api/api.ts` (lines 32–34)
- **Evidence:** `laravel` (`split(",")[0]`) and `fastapi` (`split(",")[1]`) split comma-separated env values, whereas `dotnet` passes `process.env.SKEW_LINE_DOTNET_BASE_URL` directly to `validateBackendBaseUrl()`. With `.env.local`'s `http://localhost:8000,http://127.0.0.1:8000`, `new URL(...)` throws `Backend base URL is malformed.`
- **Impact:** Local dev runs using `.env.local` as-is will fail URL validation on any `.NET` BFF call.
- **Remediation:** Configure `SKEW_LINE_DOTNET_BASE_URL` as a single canonical URL (HTTPS in production).
- **Verification Result:** Documented; no insecure fallback added.

### L3-F03 — Missing Historical Phase L.0 Audit Report in Working Tree
- **Severity:** Low (Audit Trail)
- **Evidence:** `PREPFORD_N_PHASE_L0_INDEPENDENT_FRONTEND_RELEASE_AUDIT.md` is not present in `C:\Users\gitau\Documents\PrepFord-N`.
- **Verification Result:** Documented per Section 3.1 baseline rules.

### L3-F04 — Production Dependency Advisories (`npm audit --omit=dev`)
- **Severity:** Low / Moderate-High (Residual Risk)
- **Evidence:** `npm list --depth=0` confirms `next@15.5.29`, `next-auth@4.24.15`, `axios@1.22.0`. `npm audit --omit=dev --json` reports **15 advisories** (0 critical, 12 high, 3 moderate):
  - Direct: `next` (moderate, fix requires SemVer major `16.5.2`), `js-cookie` (`<=3.0.5`, high, fix available).
  - Transitive: `@tiptap/core`, `happy-dom`, `linkify-it`, `markdown-it`, `nanoid`, `postcss` (via `next` 16.5.2), `preact`, `prosemirror-view`, `semver` (moderate), `sharp`, `source-map-js`, `ws`, `yaml` (moderate).
- **Impact:** No critical advisories; major-version Next.js upgrade (`16.5.2`) is intentionally deferred to avoid breaking changes.
- **Verification Result:** Documented; no `--force` or unreviewed major upgrades applied.

---

## 3. Independent Verification Checklist (14 Controls)

| # | Control | Verification Result | Evidence |
|---:|---|---|---|
| 1 | Live provider authority | **PARTIALLY VERIFIED** | `LiveBackendUnavailableProvider` (`isSimulated: false`) enforced in prod; live `.NET` backend unreachable/unauthenticated |
| 2 | Server-side scoring authority | **PARTIALLY VERIFIED** | BFF `exam/upserts/route.ts` + `validateUpsertPayloadIntegrity` reject forged fields (`SCORE-01`, `SCORE-02`); live `.NET` scoring unverified |
| 3 | Server-controlled Tutor mode | **VERIFIED (BFF)** | `exam/route.ts` enforces `requireServerTutorClaim: true`; URL `?dynamicExamMode=tutor` rejected when server `selectedMode !== "Tutor"` (`TUTOR-01`, `TUTOR-02`) |
| 4 | Authorized submitted Review | **VERIFIED (BFF)** | `hasSubmittedExamAttempt()` blocks `InProgress`, `Paused`, `Expired`, `Failed`, `Abandoned`, `Cancelled` & `design.reviewable === false` (`REVIEW-01`) |
| 5 | Recursive answer-key sanitization | **VERIFIED (BFF)** | `assessmentIntegrity.ts` strips nested keys across `exam`, `section`, and `question` routes (`KEY-01`..`KEY-04`) |
| 6 | Server-side identity & ownership | **VERIFIED (BFF)** | `verifyLearnerSession` + `matchRecordOwner` + `resolveRecordNclexPathway` + `stripClientIdentityParams` (`AUTH-01`, `OWN-01`, `ISO-01`..`ISO-03`) |
| 7 | Backend subscription enforcement | **UNVERIFIED (LIVE)** | `exam/diy/route.ts` preserves backend subscription gate; live `.NET` entitlement checks not executed |
| 8 | Production fixture isolation | **VERIFIED** | `isSimulatedModeAllowed("production") === false`; `setFrontendDataProvider` rejects `isSimulated`; workspaces use `getFrontendDataService()` (`SIM-01`) |
| 9 | Honest outage failure states | **VERIFIED** | `LiveProviderUnavailableError` thrown in prod; BFF returns 401/403/500, never HTTP 200 empty sessions |
| 10 | PREform design & theme parity | **VERIFIED** | `tests/preform-navbar-theme-parity.test.ts` & `tests/preform-parity.test.ts` pass |
| 11 | Public metadata & JSON-LD | **VERIFIED** | `tests/seo-geo-aeo.test.ts` passes (`SEO-01`, `SEO-04`, `GEO-01`) |
| 12 | Protected content boundaries | **VERIFIED** | `robots.ts`, `sitemap.ts`, `noindex`, and BFF `verifyLearnerSession` gates verified (`SEO-02`, `SEO-03`, `SEC-SEO-01`) |
| 13 | Route status codes & redirects | **VERIFIED** | `redirect: "manual"` in BFF routes; `not-found.tsx` and 12 excluded non-NCLEX layouts verified (`SEO-05`, `SEO-06`) |
| 14 | Dependency & regression checks | **VERIFIED** | `npm test` 138/138 passing; `npm audit --omit=dev` 0 critical |
