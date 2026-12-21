# PREPFORD-N — PHASE N.5 AUTOMATED AND BROWSER TEST REPORT

**Date:** 2026-12-21  
**Status:** Automated-Tested & Local Browser-Verified

---

## 1. Automated Verification Commands

| Command | Exit Code | Result |
|---|---|---|
| `npx tsc --noEmit` | `0` | Passed with 0 type errors |
| `npm run lint` | `0` | Passed (`No ESLint warnings or errors`) |
| `git diff --check` | `0` | Passed |
| `npm test` | `0` | `222/222` passed (`0` failed, `0` skipped), including `6/6` new Phase N.5 tests in `tests/phase-n5-seo-verification.test.ts` |
| `npm run build` | `0` | Production build succeeded (`488/488` static pages generated) |

## 2. Local Production Browser Verification (`http://localhost:3099`, `next start`)

Tested via headless Chromium (`playwright-core`) at Desktop (`1280x800`), Mobile (`390x844`), and with `dark` class toggle:

| Route | Title Verified | Canonical Verified | Robots | H1 | JSON-LD Valid | Overflow (1280 / 390) | `(0)` Count Exposed |
|---|---|---|---|---|---|---|---|
| `/` | `PrepFord — NCLEX-RN & NCLEX-PN Exam Preparation` | `https://www.prepford.com` | `index, follow` | Present | `2` | `false / false` | `false` |
| `/nclex-rn` | `NCLEX-RN Exam Preparation \| Practice Questions & Study Resources \| PrepFord` | `https://www.prepford.com/nclex-rn` | `index, follow` | Present | `2` | `false / false` | `false` |
| `/nclex-pn` | `NCLEX-PN Exam Preparation \| Practical Nursing Practice \| PrepFord` | `https://www.prepford.com/nclex-pn` | `index, follow` | Present | `2` | `false / false` | `false` |
| `/study-guide` | `Nursing Study Guide & Clinical Notes \| PrepFord` | `https://www.prepford.com/study-guide` | `index, follow` | Present | `2` | `false / false` | `false` |
| `/pages/subscriptions` | `NCLEX-RN & NCLEX-PN Study Plans and Pricing \| PrepFord` | `https://www.prepford.com/pages/subscriptions` | `index, follow` | Present | `1` | `false / false` | `false` |
| `/pages/faqs` | `NCLEX Preparation FAQs \| PrepFord` | `https://www.prepford.com/pages/faqs` | `index, follow` | Present | `2` | `false / false` | `false` |
| `/study-guide/medical-surgical/cardiovascular-disorders` | `PrepFord NCLEX \| Cardiovascular Disorders & Heart Failure` | `https://www.prepford.com/study-guide/medical-surgical/cardiovascular-disorders` | `index, follow` | Present | `2` | `false / false` | `false` |
| `/study-guide/pharmacology/critical-antidotes` | `PrepFord NCLEX \| High-Yield Clinical Antidotes & Toxicities` | `https://www.prepford.com/study-guide/pharmacology/critical-antidotes` | `index, follow` | Present | `2` | `false / false` | `false` |
| `/auth/login` | `PrepFord NCLEX \| Candidate Sign In` | None | `noindex, nofollow` | Present | `1` | `false / false` | `false` |
| `/auth/register` | `PrepFord NCLEX \| Create Candidate Account` | None | `noindex, nofollow` | Present | `1` | `false / false` | `false` |

Also verified via `curl.exe` against `http://localhost:3099`:
- `/robots.txt` references `Sitemap: https://www.prepford.com/sitemap.xml`
- `/sitemap.xml` outputs `https://www.prepford.com` canonical URLs with `lastmod` `2026-12-21`.

## 3. Verification Boundaries

- **Automated-tested:** Yes (`222/222`).
- **Browser-verified (local `next start`):** Yes (all 10 routes above).
- **Production-verified (post-N.5):** Not verified (release authorization not granted; no deployment performed).
- **Search Console verified:** Not verified (requires operator access post-deployment).
