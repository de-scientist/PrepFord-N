# PREPFORD-N — PHASE K.1
# SEO, GEO & AEO Implementation Report

**Date:** 2026-12-02
**Product Brand:** **PrepFord NCLEX**

---

## 1. Search Engine Optimization (SEO)

- **Root & Route Metadata:**
  - `src/app/layout.tsx`: `PrepFord NCLEX | %s` title template, icons (`/favicon.ico`, `/favicon-16x16.png`, `/favicon-32x32.png`, `/apple-touch-icon.png`, `/prepford-logo.png`), and `viewport.themeColor`.
  - `src/app/(web)/layout.tsx`: `metadataBase`, Open Graph & Twitter card metadata referencing verified `/images/illustrations/prepford-landing-hero.png`, and `WebSite` + `Organization` (with verified `/prepford-logo.png`) + `ItemList` JSON-LD.
  - `src/app/(web)/page.tsx`, `/nclex-rn`, `/nclex-pn`, `/pages/faqs`, `/pages/about-us`: Unique titles, meta descriptions, canonical URLs, and Open Graph tags.
- **Technical Crawling & Manifest:**
  - Created `src/app/robots.ts` (`/robots.txt`).
  - Created `src/app/sitemap.ts` (`/sitemap.xml`) containing exclusively 12 approved public URLs.
  - Created `src/app/manifest.ts` (`/manifest.webmanifest`) with PrepFord NCLEX icons and theme color.

---

## 2. Generative Engine Optimization (GEO)

- Public landing page (`/`), `/nclex-rn`, `/nclex-pn`, `/pages/about-us`, and `/pages/faqs` consistently identify the product as **PrepFord NCLEX**.
- Explicit, authoritative distinction between **NCLEX-RN** (Registered Nurse, 6-step NCSBN CJMM) and **NCLEX-PN** (LPN/LVN, 4-step Procedural Care).
- Clear, honest descriptions of CAT, RAT, StandAlone, Tutor Mode, Assessment Mode, and Client Needs.
- Zero fabricated institutional affiliations, endorsements, or pass-rate guarantees; explicit non-NCSBN independence disclaimer preserved.

---

## 3. Answer Engine Optimization (AEO)

- Added visible **NCLEX Preparation Guide & FAQs** section (`src/components/home/geo-aeo-faq.tsx`) on the landing page with matching `FAQPage` JSON-LD strictly reflecting the visible Q&As.
- Replaced copy-pasted `/pages/faqs` with a dedicated PrepFord NCLEX FAQ page containing 7 concise learner Q&As + `FAQPage` & `BreadcrumbList` JSON-LD.
- Added `BreadcrumbList` + `Course` JSON-LD on `/nclex-rn` and `/nclex-pn` using `SITE_URL` consistently.

---

## 4. Privacy & Indexing Boundaries

| Private / Excluded Area | Robots Directive (`robots.ts`) | Page Metadata (`robots`) | Sitemap Inclusion |
|---|---|---|---|
| `/dashboards/nclex-rn/*` | `Disallow: /dashboards/` | `index: false, follow: false` (layout + all 13 nested routes) | Excluded |
| `/dashboards/nclex-pn/*` | `Disallow: /dashboards/` | `index: false, follow: false` (layout + all 13 nested routes) | Excluded |
| `/auth/*` | `Disallow: /auth/` | `index: false, follow: false` (`src/app/(web)/auth/layout.tsx`) | Excluded |
| `/api/*`, `/web/*`, `/admin`, `/pages/entrance` | Explicitly Disallowed | N/A | Excluded |

Zero private learner data is exposed in metadata, structured data, or sitemap entries.
