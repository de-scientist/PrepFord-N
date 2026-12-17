# PREPFORD-N — INDEPENDENT VERIFICATION REPORT (SEO, GEO & AEO)

**Verification Date:** 2026-12-11  
**Scope:** Independent technical, security, and production-build verification of PrepFord-N SEO, GEO, and AEO implementation.

---

## 1. Verified Capabilities

1. **Technical SEO & Metadata Integrity**
   - `buildPublicMetadata` and `stripBrandSuffix` verified via unit tests (`SEO-01`) to eliminate duplicate `PrepFord NCLEX` suffixes and enforce canonical paths, Open Graph, and Twitter metadata.
   - `npm run build` compiled all 483 routes with zero metadata/type/route errors.
2. **Dynamic Sitemap & Robots**
   - `sitemap.ts` verified (`SEO-02` + live `GET /sitemap.xml` HTTP 200) to include all 33 canonical public routes (16 static + 7 Study Guide categories + 10 Study Guide subjects) and zero private/auth/API/excluded routes.
   - `robots.ts` verified (`SEO-03` + live `GET /robots.txt` HTTP 200) to allow public educational routes and `/llms.txt` while disallowing `/dashboards/`, `/auth/`, `/api/`, `/web/`, `/pages/exams/`, and utility routes.
3. **`llms.txt` AI Crawler Readiness**
   - `GET /llms.txt` verified (`GEO-01` + live HTTP 200) returning `text/plain; charset=utf-8` with verified public URLs, RN/PN scope descriptions, and zero secret/fixture/API leakage.
4. **Structured Data (JSON-LD)**
   - `serializeJsonLd` verified (`SEO-04`) to escape `<`, `>`, `&` and avoid fabricated `aggregateRating` or institutional claims.
5. **HTTP 404 & Excluded Route Handling**
   - Live `next start` verification confirmed genuine HTTP `404` on `/nonexistent-seo-404-test` and `/pages/exams/ati-teas` (no soft 404 HTTP 200).
6. **Assessment Security & Simulated Provider Isolation**
   - All 130 pre-existing security, assessment-integrity, BFF-scope, and parity tests continue to pass alongside the 8 new SEO/GEO/AEO tests (138/138 total).
   - `isSimulatedModeAllowed("production")` remains `false`; no public SEO file imports `devFixtures`.

---

## 2. Partially Verified / External Dependencies

1. **Public Question Bank Expansion (.NET Backend Dependency)**:
   - PrepFord-N's `/api/nexus/strata/assessment/question` endpoint requires learner authentication (`verifyLearnerSession`) and strips answer keys. There is currently no anonymous public-sample-question endpoint in the .NET/Strata backend. Public question discoverability is therefore limited to curated public sample scenarios on `/nclex-rn` and `/nclex-pn` rather than a dynamically indexed public question bank.
2. **Google Search Console & Bing Webmaster Tools**:
   - External search console verification, live sitemap submission, and Google Rich Results / URL Inspection require production domain deployment and account access (not available in local workspace).
3. **Production Domain Environment Variable**:
   - `SITE_URL` defaults to `https://prepford.com` when `SKEW_LINE_APP_DOMAIN` is unset. Production deployment must ensure `SKEW_LINE_APP_DOMAIN` matches the canonical HTTPS origin.

---

## 3. Remaining Technical Debt

- **Client-Rendered Legal/Policy Fallback**: `src/app/(web)/pages/(more)/privacy-policy/page.tsx` still fetches `/NextPolicy` client-side with a static fallback paragraph. Converting it to server-side rendering or enriching the static fallback would further improve non-JS crawler readability.
- **Rewritten Legacy URLs**: `next.config.ts` uses `rewrites()` for `/faq`, `/about`, `/contact`, etc., rather than 301 redirects. Canonical tags on the target pages mitigate duplicate indexing, though 301s could be considered in a future routing cleanup if legacy URLs are not required to stay in the address bar.

---

## 4. Recommended Next Actions

1. Verify `SKEW_LINE_APP_DOMAIN` is set to the authoritative HTTPS production domain in deployment settings.
2. Deploy and execute the checklist in `PREPFORD_N_SEARCH_ENGINE_INDEXING_READINESS.md` (Google Search Console + Bing Webmaster Tools).
3. If desired, coordinate with the .NET backend team to introduce an explicitly approved, public-safe sample question endpoint (without private exam-bank IDs or premature answer keys) for future `/questions/[slug]` expansion.
