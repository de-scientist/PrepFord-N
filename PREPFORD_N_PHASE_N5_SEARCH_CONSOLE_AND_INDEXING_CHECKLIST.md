# PREPFORD-N — PHASE N.5 SEARCH CONSOLE AND INDEXING CHECKLIST

**Date:** 2026-12-21  
**Status:** Ready for Operator Execution (Search Console Access Not Available in Sandbox)

---

## 1. Pre-Submission Prerequisites (After Release Authorization)

1. Confirm Vercel environment variable `SKEW_LINE_APP_DOMAIN` is either unset or set to `https://www.prepford.com`.
2. Deploy Phase N.5 changes to production (`https://www.prepford.com`).
3. Verify live `https://www.prepford.com/robots.txt` shows `Sitemap: https://www.prepford.com/sitemap.xml`.
4. Verify live `https://www.prepford.com/sitemap.xml` lists `https://www.prepford.com` URLs with HTTP 200.

## 2. Google Search Console Verification & Submission

1. **Property Type:** Verify **Domain property** (`prepford.com`) via DNS TXT record, or **URL-prefix property** (`https://www.prepford.com/`).
2. **Submit Sitemap:** In Search Console -> Sitemaps, submit `https://www.prepford.com/sitemap.xml`.
3. **Priority URL Inspection Candidates:**
   - `https://www.prepford.com/`
   - `https://www.prepford.com/nclex-rn`
   - `https://www.prepford.com/nclex-pn`
   - `https://www.prepford.com/study-guide`
   - `https://www.prepford.com/pages/subscriptions`
   - `https://www.prepford.com/pages/faqs`
   - `https://www.prepford.com/study-guide/medical-surgical/cardiovascular-disorders`
   - `https://www.prepford.com/study-guide/pharmacology/critical-antidotes`
4. **Canonical & Indexing Checks:** Confirm Google-selected canonical matches user-declared canonical (`https://www.prepford.com/...`) and `/auth/*`, `/dashboards/*` remain excluded (`noindex` / `Disallow`).

## 3. Verification Status

- **Search Console Verified:** Not verified (requires operator Search Console access after deployment).
