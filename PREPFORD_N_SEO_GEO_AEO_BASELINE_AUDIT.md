# PREPFORD-N — SEO, GEO & AEO BASELINE AUDIT

**Audit Date:** 2026-12-11  
**Repository:** `c:\Users\gitau\Documents\PrepFord-N` (branch `main`)  
**Baseline Validation:**  
- `npm test`: 130/130 tests passing (`npx tsx --import ./tests/register-server-only.mjs --test tests/*.test.ts`)  
- `npm run lint`: Passed (0 ESLint warnings or errors)  
- `npx tsc --noEmit`: Running / verified in baseline check

---

## 1. Executive Summary

PrepFord-N already has an initial Next.js App Router SEO foundation on its primary landing routes (`/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/pages/about-us`, `/pages/faqs`), strong assessment-integrity and route-boundary enforcement (`src/middleware.ts`, `src/lib/config/nclexRouteBoundary.ts`, `src/lib/security/assessmentIntegrity.ts`, `src/lib/frontend-data/liveGuardProvider.ts`), and `robots: { index: false, follow: false }` on `/auth/*` and `/dashboards/nclex-rn/*`, `/dashboards/nclex-pn/*`.

However, significant gaps remain across technical SEO consistency, canonicalization of rewritten/duplicate routes, dynamic sitemap coverage, AI crawler readiness (`/llms.txt`), reusable structured-data utilities, editorial/content-trust pages, public educational depth, and a branded HTTP 404 experience.

---

## 2. Classification Legend

- **Implemented & Verified**: Present, accurate, and aligned with requirements.
- **Implemented — Requires Enhancement**: Present but incomplete, inconsistent, or has defects (e.g., double brand suffix, missing canonicals, missing JSON-LD).
- **Partially Implemented**: Foundations exist, but key sub-capabilities are missing.
- **Missing**: Not implemented in the codebase.
- **Blocked by External Dependency**: Cannot be completed or verified without external account/backend changes.
- **Unsafe to Expose Publicly**: Protected exam/learner/dev-fixture resources that must remain private.

---

## 3. Baseline Inventory & Evidence

### 3.1 Technical SEO

| Area | Status | Evidence & File References | Identified Gaps & Risks | Recommended Remediation | Priority |
|---|---|---|---|---|---|
| Root & `(web)` Metadata | Implemented — Requires Enhancement | `src/app/layout.tsx`, `src/app/(web)/layout.tsx` | `src/app/(web)/layout.tsx` sets `metadataBase: new URL(SITE_URL)`, `title.template: "PrepFord NCLEX | %s"`, OpenGraph, Twitter, and `robots: { index: true, follow: true }`. However, child pages using `title: "Features | PrepFord NCLEX"` or `title: "... | PrepFord NCLEX Prep"` trigger **double brand suffixes**. | Standardize page titles (either short titles using the layout template or `title.absolute`) and centralize metadata generation via a shared helper (`src/lib/seo/metadata.ts`). | P0 |
| Duplicate Brand Suffixes | Implemented — Requires Enhancement | `src/app/(web)/features/page.tsx` (`"Features | PrepFord NCLEX"`), `src/app/(web)/educators/page.tsx` (`"For Educators | PrepFord NCLEX"`), `src/app/(web)/study-guide/[category]/page.tsx` (`"... | PrepFord NCLEX Prep"`), `src/app/(web)/study-guide/[category]/[subject]/page.tsx` (`"... | PrepFord NCLEX Study Guide"`) | Renders `PrepFord NCLEX | Features | PrepFord NCLEX`, etc. Inconsistent brand naming (`PrepFord` vs `PrepFord NCLEX` vs `PrepFord NCLEX Prep`). | Remove manual suffixes when using template, or use `title.absolute` consistently via shared SEO metadata builder. | P0 |
| Missing Page Metadata & Canonicals | Missing / Partially Implemented | `src/app/(web)/pages/subscriptions/page.tsx`, `src/app/(web)/pages/(more)/blogs/page.tsx`, `src/app/(web)/pages/(more)/privacy-policy/page.tsx`, `src/app/(web)/pages/(more)/terms-of-service/page.tsx`, `src/app/(web)/pages/contact-us/page.tsx`, `src/app/(web)/educators/page.tsx`, `src/app/(web)/study-guide/[category]/page.tsx`, `src/app/(web)/study-guide/[category]/[subject]/page.tsx` | Client-only pages (`"use client"`) cannot export `metadata`, causing them to inherit generic `(web)/layout.tsx` title/description/canonical (`/`). Study guide dynamic routes lack `alternates.canonical`, OpenGraph, and Twitter metadata. | Convert public pages to Server Component wrappers exporting `metadata` (rendering client components where interactive), and add `alternates.canonical`, OpenGraph, and Twitter to all public routes including study-guide category/subject pages. | P0 |
| Duplicate Route & Rewrite Canonicals | Implemented — Requires Enhancement | `next.config.ts` (`rewrites()`), `src/app/(web)/pages/exams/nclex-rn/layout.tsx`, `src/app/(web)/pages/exams/nclex-pn/layout.tsx` | `next.config.ts` rewrites `/faq` -> `/pages/faqs`, `/about` -> `/pages/about-us`, `/subscriptions` -> `/pages/subscriptions`, `/contact` -> `/pages/contact-us`, `/blog` -> `/pages/blogs`, `/testimonials` -> `/pages/reviews`, `/privacy-policy` -> `/pages/privacy-policy`, `/terms-and-conditions` -> `/pages/terms-of-service`. Additionally, `/pages/exams/nclex-rn` and `/pages/exams/nclex-pn` render the exact same content as `/nclex-rn` and `/nclex-pn` while declaring self-referential canonicals (`/pages/exams/nclex-rn`). | Point `/pages/exams/nclex-rn` and `/pages/exams/nclex-pn` canonicals to `/nclex-rn` and `/nclex-pn` with `robots: { index: false, follow: true }`, and ensure all rewritten routes declare explicit canonicals to their authoritative URL. | P0 |
| Placeholder / Misaligned Public Pages | Implemented — Requires Enhancement | `src/app/(web)/pages/(more)/blogs/page.tsx` (contains `EntrancePage` with out-of-scope `ATI_TEAS`, `HESI_A2`, etc.), `src/app/(web)/pages/(more)/reviews/page.tsx` (contains generic `AboutPage` with unverified `"50K+ Students"`, `"98% Satisfaction Rate"` claims), `src/app/(web)/pages/(more)/terms-of-service/page.tsx` (contains placeholder comment `// Replace this with your actual terms content`), `src/app/(web)/pages/(more)/privacy-policy/page.tsx` (minimal client-fetched fallback) | Unverified marketing stats (`50K+ Students`, `98%`) and out-of-scope exam references in `blogs/page.tsx` hurt trust and E-E-A-T/GEO accuracy. Placeholder Terms of Service and thin Privacy Policy are indexed in `sitemap.ts`. | Enhance `blogs/page.tsx` into a genuine NCLEX-RN/PN educational learning hub (preserving route compatibility), replace unverified stats in `reviews/page.tsx` with grounded PrepFord-N learner feedback/overview, and provide complete, accurate Terms of Service and Privacy Policy pages. | P0 |
| XML Sitemap (`src/app/sitemap.ts`) | Partially Implemented | `src/app/sitemap.ts` | Static list of 12 routes with hardcoded `lastModified = new Date("2026-12-02")`. Misses `/features`, `/educators`, `/explore`, `/editorial-policy`, all 7 `/study-guide/[category]` hubs, and all 10 `/study-guide/[category]/[subject]` pages. | Dynamically include all verified public routes: `/features`, `/educators`, `/editorial-policy`, `/explore`, all `STUDY_GUIDE_CATEGORIES`, and all `STUDY_GUIDE_CATEGORIES[].subjects`, using canonical URLs only and excluding auth/dashboard/exam/API/non-NCLEX routes. | P0 |
| `robots.txt` (`src/app/robots.ts`) | Implemented — Requires Enhancement | `src/app/robots.ts` | Allows `/` and selected `/pages/*` routes; disallows `/dashboards/`, `/auth/`, `/api/`, `/web/`, `/admin`, `/pages/entrance`, `/pages/exams/*` (except misses explicit `/pages/exams/nclex-rn` noindex alignment), `/pages/shop`. Does not explicitly allow `/features`, `/educators`, `/editorial-policy`, `/llms.txt`, and does not disallow `/pages/actions`, `/pages/create`, `/pages/seek`, `/pages/heed/`. | Refine `allow` and `disallow` directives so all public educational routes and `/llms.txt` are crawlable while internal utility/authenticated paths are disallowed. | P1 |
| `llms.txt` | Missing | Neither `public/llms.txt` nor `src/app/llms.txt/route.ts` exists. | Answer engines and AI crawlers lack a machine-readable overview of PrepFord NCLEX, its RN/PN pathways, study guide taxonomy, editorial principles, and public URLs. | Implement `/llms.txt` via `src/app/llms.txt/route.ts` (dynamic from `SITE_URL` and `STUDY_GUIDE_CATEGORIES`) containing only verified public URLs and accurate platform scope. | P0 |
| Branded 404 Experience (`not-found.tsx`) | Missing | `src/app/not-found.tsx` does not exist. `src/middleware.ts` rewrites excluded non-NCLEX paths to `/_not-found` with `status: 404`. | Users hitting invalid routes see Next.js's bare default 404 page without PrepFord NCLEX branding, RN/PN navigation, or resource discovery. | Create `src/app/not-found.tsx` (branded, responsive, light/dark compatible, with RN/PN links, Study Guide links, and search/explore link) and verify genuine 404 HTTP status codes. | P0 |
| Internal Route `noindex` Controls | Partially Implemented | `src/app/(web)/auth/layout.tsx`, `src/app/dashboards/nclex-rn/layout.tsx`, `src/app/dashboards/nclex-pn/layout.tsx`, `src/app/web/(nexus)/layout.tsx` | `auth/layout.tsx` and `dashboards/nclex-{rn,pn}/layout.tsx` set `robots: { index: false, follow: false }`, but `src/app/web/(nexus)/layout.tsx` and `src/app/(web)/pages/seek/page.tsx` / `create` / `actions` / `heed` lack `noindex`. | Add `robots: { index: false, follow: false }` to `src/app/web/(nexus)/layout.tsx` and internal utility pages. | P1 |

---

### 3.2 Structured Data (JSON-LD)

| Area | Status | Evidence & File References | Identified Gaps | Recommended Remediation | Priority |
|---|---|---|---|---|---|
| Site-wide `WebSite`, `Organization`, `SiteNavigationElement` | Implemented — Requires Enhancement | `src/app/(web)/layout.tsx` | Inline JSON-LD exists in `(web)/layout.tsx`, but lacks a centralized safe-serialization utility (`src/lib/seo/structuredData.ts`) and lacks `WebPage` / `BreadcrumbList` / `LearningResource` / `Article` across Study Guide, Features, Educators, and Editorial Policy pages. | Create `src/lib/seo/structuredData.ts` with safe JSON-LD escaping (`<` -> `\u003c`) and reusable builders for `BreadcrumbList`, `Course`, `LearningResource`, `Article`, `FAQPage`, and `WebPage`. | P1 |
| `Course` & `BreadcrumbList` on `/nclex-rn`, `/nclex-pn` | Implemented & Verified | `src/app/(web)/nclex-rn/page.tsx`, `src/app/(web)/nclex-pn/page.tsx` | Both export `Course`, `CourseInstance`, and `BreadcrumbList` matching visible content without fabricated ratings/accreditation. | Keep and align with shared structured-data builders. | P2 |
| `FAQPage` on `/pages/faqs` | Implemented & Verified | `src/app/(web)/pages/(more)/faqs/page.tsx` | Valid `FAQPage` + `BreadcrumbList` matching visible 7 FAQs. | Expand FAQs if helpful and keep synced with visible DOM. | P2 |
| Study Guide JSON-LD | Missing | `src/app/(web)/study-guide/page.tsx`, `[category]/page.tsx`, `[subject]/page.tsx` | No `BreadcrumbList`, `LearningResource`, or `Article` JSON-LD on any Study Guide index, category, or subject page. | Add `BreadcrumbList` + `CollectionPage`/`LearningResource` on `/study-guide` and `[category]`, and `BreadcrumbList` + `Article`/`LearningResource` on `[category]/[subject]`. | P1 |

---

### 3.3 GEO & AEO (Generative & Answer Engine Optimization)

| Area | Status | Evidence & File References | Identified Gaps | Recommended Remediation | Priority |
|---|---|---|---|---|---|
| Public Programme & Pathway Pages | Implemented — Requires Enhancement | `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/features`, `/educators` | `/nclex-rn` and `/nclex-pn` are rich, but `study-guide/page.tsx` wraps a `"use client"` component (`StudyGuideIndexClient`) with only a loading fallback on initial SSR (`Loading clinical study guide…`), meaning crawlers/answer engines without full JS execution may miss the 7-domain curriculum links! | Render server-accessible semantic HTML summary/curriculum links or SSR-initial content on `/study-guide` so crawlers see all 7 domains and topics immediately in SSR HTML. | P0 |
| Subject & Topic Hubs (`/study-guide/[category]` & `[subject]`) | Implemented — Requires Enhancement | `src/lib/study-guide-data.ts`, `src/app/(web)/study-guide/[category]/page.tsx`, `[subject]/page.tsx` | 7 categories exist with 10 total subjects. Each subject page has structured sections, key points, and clinical alerts, plus Next/Prev links, but lacks AEO-oriented Q&A summaries, RN/PN pathway cross-links, and structured data. | Enhance category & subject pages with AEO-friendly Q&A/learning-objective blocks, cross-links to `/nclex-rn` and `/nclex-pn`, and `LearningResource`/`Article` JSON-LD. | P1 |
| Editorial & Educational Trust Signals | Missing | No `/editorial-policy` page exists; `about-us` briefly mentions clinical rationales and NCSBN non-affiliation. | Answer engines and YMYL (Your Money Your Life — healthcare/nursing education) evaluators require clear editorial standards, content boundaries, source/reference practices, and disclaimers. | Create `/editorial-policy` (and link from footer, Study Guide, and `llms.txt`) explaining PrepFord NCLEX's content standards, clinical scope boundaries, update practices, and educational disclaimers without fabricating reviewer credentials. | P0 |
| Public Question Discoverability & Assessment Security | Unsafe to Expose Publicly (Protected) / Partially Implemented (Curated Samples) | `src/app/api/nexus/strata/assessment/question/route.ts` (requires `verifyLearnerSession` + strips answer keys via `stripAnswerKeysFromQuestionList`), `src/lib/frontend-data/devFixtures.ts` (`DEV_QUESTIONS` isolated by `isSimulatedModeAllowed` and `LiveBackendUnavailableProvider`), `src/app/(web)/nclex-rn/page-client.tsx` & `nclex-pn/page-client.tsx` (curated interactive sample questions) | There is **no** anonymous/public question-bank endpoint in the .NET backend BFF (`question/route.ts` enforces 401 for anonymous callers). Public pages must NOT expose `DEV_QUESTIONS` or protected exam endpoints. | Document the backend dependency clearly; keep all private question-bank/exam/answer-key endpoints strictly protected; use only explicitly curated, non-bank public sample scenarios on `/nclex-rn` and `/nclex-pn` without exposing `correctOptionIds` or backend exam payloads. | P0 (Security) |

---

### 3.4 Application & Security Boundaries

| Boundary | Status | Evidence & File References | Verification Notes |
|---|---|---|---|
| Public vs Authenticated Routes | Implemented & Verified | `src/app/(web)/auth/layout.tsx`, `src/app/dashboards/nclex-rn/layout.tsx`, `src/app/dashboards/nclex-pn/layout.tsx` | Auth and dashboard layouts enforce `noindex, nofollow`. |
| Protected Exam & Question Endpoints | Implemented & Verified | `src/app/api/nexus/strata/assessment/{question,section,exam,result,assessment}/route.ts`, `src/lib/security/assessmentIntegrity.ts` | Anonymous callers receive 401; answer keys (`correctOptionIds`, `scoreWeight`, `rationale`, `isCorrect`) are stripped in Assessment/unsubmitted Review mode. |
| Simulated Provider Isolation | Implemented & Verified | `src/lib/frontend-data/service.ts`, `src/lib/frontend-data/liveGuardProvider.ts`, `src/lib/frontend-data/devFixtures.ts` | `NODE_ENV === "production"` blocks `DevFixtureProvider` and throws `LiveProviderUnavailableError` instead of falling back to `DEV_QUESTIONS`. |
| Non-NCLEX Route Boundary | Implemented & Verified | `src/lib/config/nclexRouteBoundary.ts`, `src/middleware.ts` | Excluded tracks (`ati-teas`, `hesi-a2`, `lpn-nursing`, `rn-nursing`, `pre-nursing`, `cna`, `ged`, `certification`, `praxis`, `admin`) return HTTP 404. |

---

## 4. External Dependencies

1. **Public Question Bank Endpoint (.NET Backend)**: Currently no anonymous public-sample-question endpoint exists in the .NET/Strata backend (`question/route.ts` is strictly learner-authenticated). Any future expansion to hundreds of indexable public practice questions requires a dedicated, explicitly approved public-safe .NET endpoint that never exposes private exam items or answer keys prematurely.
2. **Search Console & Webmaster Tools**: Google Search Console and Bing Webmaster Tools property verification, sitemap submission, and live URL inspection require production domain DNS/owner access and cannot be executed from the local repository.
3. **Production Environment Variables**: `SKEW_LINE_APP_DOMAIN` must be set to the authoritative HTTPS production origin (e.g., `https://prepford.com`) in deployment configuration so `SITE_URL`, `sitemap.xml`, `robots.txt`, `llms.txt`, and canonicals resolve to the live domain.
