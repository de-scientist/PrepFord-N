# PREPFORD-N — EXTERNAL SEARCH ENGINE INDEXING READINESS CHECKLIST

**Date:** 2026-12-11  
**Target Domain:** `https://prepford.com` (or configured `SKEW_LINE_APP_DOMAIN`)

> **Note:** External search-console verification and live indexing have **not** been executed from this local workspace because external Google Search Console / Bing Webmaster Tools credentials and production DNS access are outside repository scope.

---

## 1. Pre-Submission Technical Readiness (Completed in Repo)

- [x] Authoritative `SITE_URL` configured via `SKEW_LINE_APP_DOMAIN` (`src/lib/config/siteLinks.ts`).
- [x] Dynamic XML sitemap available at `/sitemap.xml` (`src/app/sitemap.ts`, 33 canonical public URLs).
- [x] Crawler directives available at `/robots.txt` (`src/app/robots.ts`) referencing `${SITE_URL}/sitemap.xml`.
- [x] AI crawler guide available at `/llms.txt` (`src/app/llms.txt/route.ts`).
- [x] Self-referencing canonicals on public pages; `noindex, follow` on duplicate exam aliases (`/pages/exams/nclex-{rn,pn}`).
- [x] `noindex, nofollow` on `/auth/*`, `/dashboards/*`, `/web/*`, and internal utility routes.
- [x] Branded HTTP `404` (`src/app/not-found.tsx`).

---

## 2. Google Search Console (Manual Post-Deploy Steps)

1. **Property Verification**:
   - Open [Google Search Console](https://search.google.com/search-console).
   - Add a **Domain property** (`prepford.com`) and verify via DNS TXT record (recommended) or HTML tag/file.
2. **Sitemap Submission**:
   - Navigate to **Indexing → Sitemaps**.
   - Submit `https://prepford.com/sitemap.xml` and confirm status shows **Success** with 33 discovered URLs.
3. **URL Inspection & Canonical Validation**:
   - Inspect `/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/study-guide/medical-surgical/cardiovascular-disorders`, and `/editorial-policy`.
   - Confirm **Google-selected canonical** matches **User-declared canonical**.
   - Request indexing for primary hubs (`/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/editorial-policy`).
4. **Structured Data & Experience Checks**:
   - Test `/nclex-rn`, `/nclex-pn`, `/pages/faqs`, and `/study-guide/medical-surgical/cardiovascular-disorders` in the [Rich Results Test](https://search.google.com/test/rich-results).
   - Monitor **Page indexing** and **Core Web Vitals** reports after initial crawl.

---

## 3. Bing Webmaster Tools (Manual Post-Deploy Steps)

1. **Property Verification**:
   - Open [Bing Webmaster Tools](https://www.bing.com/webmasters) (can import directly from verified Google Search Console property).
2. **Sitemap Submission**:
   - Submit `https://prepford.com/sitemap.xml` under **Sitemaps**.
3. **URL Inspection**:
   - Run **URL Inspection** on `/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, and `/llms.txt` to confirm HTTP 200 and clean indexing eligibility.

---

## 4. Outstanding External Dependencies

- Production deployment of these changes to the live host.
- Confirmation of `SKEW_LINE_APP_DOMAIN=https://prepford.com` in production environment variables.
- DNS / Search Console / Bing Webmaster account access by the site owner.
