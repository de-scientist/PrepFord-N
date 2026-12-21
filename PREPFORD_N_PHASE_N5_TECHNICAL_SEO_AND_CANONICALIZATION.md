# PREPFORD-N — PHASE N.5 TECHNICAL SEO AND CANONICALIZATION

**Date:** 2026-12-21  
**Status:** Implemented & Automated-Tested (Production Deployment Pending Authorization)

---

## 1. Canonical Domain Resolution

- **Verified Production Redirect Behavior:**
  - `http://prepford.com` -> `308` -> `https://prepford.com/` -> `308` -> `https://www.prepford.com/` (`200 OK`)
  - `https://prepford.com` -> `308` -> `https://www.prepford.com/` (`200 OK`)
  - `https://www.prepford.com/` -> `200 OK`
- **Codebase Fix (`src/lib/config/siteLinks.ts`):**
  - Default `SITE_URL` updated to `"https://www.prepford.com"`.
  - Added normalization so if `SKEW_LINE_APP_DOMAIN` is set to apex `http(s)://prepford.com`, `SITE_URL` resolves to `"https://www.prepford.com"`.
- **Deployment Note (Requires Authorization):** Ensure Vercel environment variable `SKEW_LINE_APP_DOMAIN` (if configured) is set to `https://www.prepford.com`. No DNS or Vercel configuration was modified.

## 2. Metadata Foundation

- `src/app/layout.tsx` and `src/app/(web)/layout.tsx` both use `metadataBase: new URL(SITE_URL)` (`https://www.prepford.com`).
- `src/app/(web)/layout.tsx` sets `openGraph.locale: "en_US"`, `robots: { index: true, follow: true }`, and canonical `SITE_URL`.
- Duplicate exam alias routes under `/pages/exams/*` continue to canonicalize to `/nclex-rn` and `/nclex-pn` with `noindex`.

## 3. Verification Status

- **Implemented & Automated-tested:** `N5-SEO-01` in `tests/phase-n5-seo-verification.test.ts`.
- **Production-verified:** Live redirect chain verified; updated canonical tags await deployment.
