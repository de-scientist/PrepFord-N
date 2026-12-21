# PREPFORD-N â€” PHASE N.6 BROWSER AND PRODUCTION READINESS REPORT

**Date:** 2026-12-21
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`
**Local Server Tested:** `http://localhost:3100` (`next start -p 3100`)
**Browser Engine:** Headless Chromium via `playwright-core`

---

## 1. Local Production Browser Verification

All 10 public routes were verified across 4 viewports (`1280x800`, `1024x768`, `390x844`, `360x800`) plus dark mode (`1280x800`):

| Route | HTTP | Title | Canonical | Robots | H1 | JSON-LD Valid / Invalid | `(0)` Count Exposed | Overflow (`1280`/`1024`/`390`/`360`/Dark) |
|---|---|---|---|---|---|---|---|---|
| `/` | `200` | `PrepFord â€” NCLEX-RN & NCLEX-PN Exam Preparation` | `https://www.prepford.com` | `index, follow` | Yes | `2 / 0` | No | `false` across all 5 |
| `/nclex-rn` | `200` | `NCLEX-RN Exam Preparation \| Practice Questions & Study Resources \| PrepFord` | `https://www.prepford.com/nclex-rn` | `index, follow` | Yes | `2 / 0` | No | `false` across all 5 |
| `/nclex-pn` | `200` | `NCLEX-PN Exam Preparation \| Practical Nursing Practice \| PrepFord` | `https://www.prepford.com/nclex-pn` | `index, follow` | Yes | `2 / 0` | No | `false` across all 5 |
| `/study-guide` | `200` | `Nursing Study Guide & Clinical Notes \| PrepFord` | `https://www.prepford.com/study-guide` | `index, follow` | Yes | `2 / 0` | No | `false` across all 5 |
| `/pages/subscriptions` | `200` | `NCLEX-RN & NCLEX-PN Study Plans and Pricing \| PrepFord` | `https://www.prepford.com/pages/subscriptions` | `index, follow` | Yes | `1 / 0` | No | `false` across all 5 |
| `/pages/faqs` | `200` | `NCLEX Preparation FAQs \| PrepFord` | `https://www.prepford.com/pages/faqs` | `index, follow` | Yes | `2 / 0` | No | `false` across all 5 |
| `/study-guide/medical-surgical/cardiovascular-disorders` | `200` | `PrepFord NCLEX \| Cardiovascular Disorders & Heart Failure` | `https://www.prepford.com/study-guide/medical-surgical/cardiovascular-disorders` | `index, follow` | Yes | `2 / 0` | No | `false` across all 5 |
| `/study-guide/pharmacology/critical-antidotes` | `200` | `PrepFord NCLEX \| High-Yield Clinical Antidotes & Toxicities` | `https://www.prepford.com/study-guide/pharmacology/critical-antidotes` | `index, follow` | Yes | `2 / 0` | No | `false` across all 5 |
| `/auth/login` | `200` | `PrepFord NCLEX \| Candidate Sign In` | None | `noindex, nofollow` | Yes | `1 / 0` | No | `false` across all 5 |
| `/auth/register` | `200` | `PrepFord NCLEX \| Create Candidate Account` | None | `noindex, nofollow` | Yes | `1 / 0` | No | `false` across all 5 |

---

## 2. Sitemap, Robots & Unauthenticated Boundary Checks

- `/robots.txt`: HTTP `200`, contains `Sitemap: https://www.prepford.com/sitemap.xml`.
- `/sitemap.xml`: HTTP `200`, **`33` unique canonical `https://www.prepford.com` URLs** (`16` static public routes + `7` Study Guide categories + `10` Study Guide subject pages, matching `tests/phase-n5-seo-verification.test.ts`). Note: earlier Phase N.5 prose mentioned `54`, whereas the verified route inventory in `sitemap.ts` produces `33` unique canonical URLs.
- Unauthenticated `/dashboards/nclex-rn`, `/dashboards/nclex-pn`, `/web/nclex-rn/vista/exam/generic`, `/web/nclex-pn/vista/exam/generic`:
  - HTTP `200` shell with `overflow1280: false`.
  - `/api/users/user?fetchtype=current` returned `401 (Unauthorized)`, confirming fail-closed learner session protection.
  - Authenticated footer/support-widget visual overlap could not be observed in-browser without an authenticated learner session (`hasSupportBtn: false`, `hasHelpLink: false` unauthenticated); footer clearance (`pb-20 md:pb-5 md:pr-36`) remains **AUTOMATED-TESTED** via `tests/phase-n4-1-verification.test.ts`.

---

## 3. Post-Deployment Production Verification Checklist

Actual production verification will occur only after an authorized production merge/deployment to `main`:

1. Verify `http://prepford.com` and `https://prepford.com` 308-redirect to `https://www.prepford.com/`.
2. Verify `https://www.prepford.com/sitemap.xml` (`33` canonical URLs) and `https://www.prepford.com/robots.txt`.
3. Verify `<link rel="canonical">`, `<title>`, `robots` meta, and JSON-LD on `/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/pages/subscriptions`, `/pages/faqs`, `/auth/register`.
4. Verify `/api/nexus/strata/assessment/exam` and `/subject` fail closed (`400` on invalid pathway, `401` on protected routes).
5. Verify RN and PN catalogue pagination totals (`4` RN subjects, `74` RN exams, `3` PN subjects, `388` PN exams) and authenticated footer/support-widget clearance.
