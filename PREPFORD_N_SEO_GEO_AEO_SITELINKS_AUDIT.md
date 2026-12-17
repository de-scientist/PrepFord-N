# PREPFORD-N — SEO, GEO, AEO & GOOGLE SITELINKS AUDIT

**Date:** 2026-12-17  
**Phase:** Phase Nine — SEO, GEO, AEO and Google Sitelinks  

---

## 1. Current State & Continuity

PrepFord-N already has an implemented SEO/GEO/AEO foundation verified by `tests/seo-geo-aeo.test.ts`:
- **Centralized Metadata (`src/lib/seo/metadata.ts`):** `buildPublicMetadata`, `buildNoIndexMetadata`, `stripBrandSuffix`, canonical URLs, Open Graph, and Twitter cards.
- **Dynamic XML Sitemap (`src/app/sitemap.ts`):** 33 canonical public URLs (16 static hubs + 7 Study Guide categories + 10 Study Guide subjects) anchored to `SITE_URL` (`https://www.prepford.com`).
- **Robots Directives (`src/app/robots.ts`):** Allows public educational hubs and `/llms.txt`; disallows `/dashboards/`, `/auth/`, `/api/`, `/web/`, `/admin`, `/pages/entrance`, `/pages/seek`, `/pages/exams/`.
- **AI Crawler Readiness (`src/app/llms.txt/route.ts`):** Serves `200 text/plain` with verified public RN/PN resources and editorial boundaries.
- **JSON-LD (`src/lib/seo/structuredData.ts`):** `Organization`, `WebSite`, `BreadcrumbList`, `Course`, `LearningResource`, `Article`, `FAQPage` via `serializeJsonLd` without fabricated ratings.
- **Private Content Protection:** Dashboard layouts (`nclex-rn/layout.tsx`, `nclex-pn/layout.tsx`) enforce `robots: { index: false, follow: false }`.

---

## 2. Google Sitelinks Eligibility Assessment

Google Sitelinks are algorithmically generated and **cannot** be manually guaranteed. Eligibility is strengthened by:
1. **Clear Hub-and-Spoke Hierarchy:** Top-level hubs (`/nclex-rn`, `/nclex-pn`, `/study-guide`, `/features`, `/pages/subscriptions`, `/pages/faqs`) are linked from the public navbar and footer.
2. **Unique Titles & Descriptions:** Verified via `SEO-01` without duplicate brand suffixes.
3. **Clean Canonicalization:** Alias routes (`/pages/exams/nclex-rn`, `/pages/exams/nclex-pn`) canonicalize to `/nclex-rn` and `/nclex-pn` with `noindex, follow`.
4. **Search Console & Bing Readiness:** Documented in `PREPFORD_N_SEARCH_ENGINE_INDEXING_READINESS.md` (requires external Search Console verification & sitemap submission).

---

## 3. PrepFord vs. QuizNurse Brand Separation

- PrepFord (`https://www.prepford.com`) and QuizNurse (`C:\Users\gitau\Documents\Nurvia-Prep`) maintain **distinct** canonical domains, `SITE_URL` constants, `Organization`/`WebSite` JSON-LD metadata, `manifest.ts`, `sitemap.ts`, `robots.ts`, and `llms.txt`.
- No QuizNurse metadata or canonical URLs leak into PrepFord, and no PrepFord metadata leaks into QuizNurse.
