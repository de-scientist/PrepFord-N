# PREPFORD — PHASE N.4.7 STUDY GUIDE ROUTE REPORT

**Date:** 2026-12-22

## Canonical Route & Audit
- **Canonical Route:** `/study-guide` (`src/app/(web)/study-guide/page.tsx`).
- **Internal Link Audit:** `git grep` across `src/` confirmed `0` internal references to `/pages/study-guide`; navbar, footer, homepage, `/nclex-rn`, `/nclex-pn`, `/sitemap.ts`, `/llms.txt`, and `not-found.tsx` all link to `/study-guide`.
- **Metadata & Sitemap:** `buildPublicMetadata` sets `canonicalPath: "/study-guide"`, `sitemap.ts` includes `/study-guide` plus all 7 domain category and subject routes.
- **External Compatibility:** `next.config.ts` now permanently redirects `/pages/study-guide` and `/pages/study-guide/:path*` to `/study-guide` and `/study-guide/:path*` without creating duplicate pages.

## Status Classification
- **Implemented:** `next.config.ts` permanent redirects.
- **Unit-test verified:** `N47-E02` in `tests/phase-n4-7-remediation.test.ts` + `N5-SEO-02/04/06`.
- **Browser verified:** `http://localhost:3098/pages/study-guide` redirected cleanly to `http://localhost:3098/study-guide` (`HTTP 200`, `1` `<h1>`, `1` `<main>`, `3` valid images).
- **Production verified:** Not tested.
