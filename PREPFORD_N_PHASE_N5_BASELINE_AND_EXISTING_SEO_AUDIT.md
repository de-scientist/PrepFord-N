# PREPFORD-N — PHASE N.5 BASELINE AND EXISTING SEO AUDIT

**Date:** 2026-12-21  
**Branch:** `main`  
**HEAD:** `e84b5c4a96eb76eb7e16f0474c197a24eac414ee`  
**Release Authorization:** NOT GRANTED  

---

## 1. Concurrent Phase N.4.1 Protection

Before implementing Phase N.5, the repository working tree was audited:
- Phase N.4.1 modifications were present in `src/app/(web)/WebChromeShell.tsx`, `src/app/api/nexus/strata/**`, `src/app/dashboards/**`, `src/app/globals.css`, `src/app/web/**`, `src/components/analytics/**`, `src/components/assessments/**`, `src/components/dashboards/**`, `src/lib/contexts/**`, `src/lib/frontend-data/liveBackendProvider.ts`, and `src/lib/learner/backendAssessments.ts`.
- Phase N.4.1 reports and `PREPFORD_N_MASTER_IMPLEMENTATION_COMMIT_AND_BROWSER_VERIFICATION_REPORT.md` were present as untracked files.
- **Protection Action:** Phase N.5 did not modify, revert, or overwrite any Phase N.4.1 file, `.env.local`, `.env*`, or the master report.

---

## 2. Live Production Audit (`https://www.prepford.com`)

Inspected via `curl.exe` on `2026-12-21`:

| URL | Redirects / Final URL | HTTP | Title Observed (Pre-N.5) | Canonical Observed (Pre-N.5) | Robots | SSR H1 | JSON-LD Count |
|---|---|---|---|---|---|---|---|
| `http://prepford.com` | 308 -> `https://prepford.com/` -> 308 -> `https://www.prepford.com/` | 200 | — | — | — | — | — |
| `https://prepford.com` | 308 -> `https://www.prepford.com/` | 200 | — | — | — | — | — |
| `https://www.prepford.com/` | `https://www.prepford.com/` | 200 | `PrepFord NCLEX \| Home — NCLEX-RN & NCLEX-PN Exam Preparation` | `https://prepford.com` (mismatch!) | `index, follow` | Present | 3 |
| `https://www.prepford.com/nclex-rn` | `https://www.prepford.com/nclex-rn` | 200 | `PrepFord NCLEX \| NCLEX-RN Exam Preparation` | `https://prepford.com/nclex-rn` (mismatch!) | `index, follow` | Present | 4 |
| `https://www.prepford.com/nclex-pn` | `https://www.prepford.com/nclex-pn` | 200 | `PrepFord NCLEX \| NCLEX-PN Exam Preparation` | `https://prepford.com/nclex-pn` (mismatch!) | `index, follow` | Present | 4 |
| `https://www.prepford.com/study-guide` | `https://www.prepford.com/study-guide` | 200 | `PrepFord NCLEX \| Nursing Study Guide & Clinical Notes` | `https://prepford.com/study-guide` (mismatch!) | `index, follow` | Present | 4 |
| `https://www.prepford.com/pages/subscriptions` | `https://www.prepford.com/pages/subscriptions` | 200 | `PrepFord NCLEX \| NCLEX-RN & NCLEX-PN Subscription Plans` | `https://prepford.com/pages/subscriptions` (mismatch!) | `index, follow` | **NO_H1** (Suspense fallback) | 2 |
| `https://www.prepford.com/pages/faqs` | `https://www.prepford.com/pages/faqs` | 200 | `PrepFord NCLEX \| FAQs — NCLEX-RN & NCLEX-PN Exam Preparation` | `https://prepford.com/pages/faqs` (mismatch!) | `index, follow` | Present | 4 |
| `https://www.prepford.com/pages/blogs` | `https://www.prepford.com/pages/blogs` | 200 | `PrepFord NCLEX \| NCLEX Learning Hub & Study Articles` | `https://prepford.com/pages/blogs` (mismatch!) | `index, follow` | Present | 4 |
| `https://www.prepford.com/pages/about-us` | `https://www.prepford.com/pages/about-us` | 200 | `PrepFord NCLEX \| About PrepFord NCLEX` | `https://prepford.com/pages/about-us` (mismatch!) | `index, follow` | Present | 4 |
| `https://www.prepford.com/auth/login` | `https://www.prepford.com/auth/login` | 200 | `PrepFord NCLEX \| Candidate Sign In` | None | `noindex, nofollow` | Present | 2 |
| `https://www.prepford.com/auth/register` | `https://www.prepford.com/auth/register` | 200 | `PrepFord NCLEX \| Candidate Sign In` (inherited!) | None | `noindex, nofollow` | Present | 2 |
| `https://www.prepford.com/robots.txt` | `https://www.prepford.com/robots.txt` | 200 | — | Sitemap: `https://prepford.com/sitemap.xml` (mismatch!) | — | — | — |
| `https://www.prepford.com/sitemap.xml` | `https://www.prepford.com/sitemap.xml` | 200 | — | `<loc>` uses `https://prepford.com/...` (mismatch!) | — | — | — |

---

## 3. Root-Cause Findings from Baseline Audit

1. **Canonical Host Split (`prepford.com` vs `www.prepford.com`):** Vercel production 308-redirects `prepford.com` to `www.prepford.com`, yet `src/lib/config/siteLinks.ts` defaulted `SITE_URL` to `https://prepford.com`.
2. **Subscriptions SSR Missing `<h1>`:** `src/app/(web)/pages/subscriptions/page.tsx` rendered `"Loading subscription catalogue…"` in its `<Suspense>` fallback without an `<h1>`.
3. **Catalogue `(0)` Exposure During Loading:** `src/components/catalogue/BackendLearningCatalogue.tsx` rendered `Practice Exams (0)` and `Subjects (0)` while `isExamsLoading` / `isSubjectsLoading` was true during SSR/initial mount.
4. **Auth Register Title Inheritance:** `/auth/register` inherited `"Candidate Sign In"` from `src/app/(web)/auth/layout.tsx`.
5. **Unsafe JSON-LD Serialization:** Several public routes used raw `JSON.stringify(...)` instead of `serializeJsonLd(...)`.

---

## 4. Verification Status Summary

- **Production-verified (pre-N.5 baseline):** Live HTTP/HTML/robots/sitemap checks completed.
- **Implemented & Automated-tested (Phase N.5):** All 5 root-cause findings above fixed in the local repository.
- **Not verified in production yet:** Changes require deployment authorization to go live on `https://www.prepford.com`.
