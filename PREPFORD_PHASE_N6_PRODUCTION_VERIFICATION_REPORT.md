# PREPFORD-N — PHASE N.6 PRODUCTION VERIFICATION REPORT

**Date:** 2026-12-21  
**Production URL:** `https://www.prepford.com`  
**Release Commit:** `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`  
**Deployment Status:** Live (`sitemap.xml` confirmed updated `lastmod: 2026-12-21T00:00:00.000Z`)  
**Final Gate Status:** **PASS**

---

## 1. Redirects, Sitemap & Robots

- `http://prepford.com/` -> `308` -> `https://prepford.com/`
- `https://prepford.com/` -> `308` -> `https://www.prepford.com/`
- `https://www.prepford.com/robots.txt`: HTTP `200`, references `https://www.prepford.com/sitemap.xml`
- `https://www.prepford.com/sitemap.xml`: HTTP `200`, `33` unique canonical `https://www.prepford.com` URLs, `0` duplicates, `0` non-canonical hosts, `lastmod` `2026-12-21`.

## 2. Production Public Route Verification (Playwright Chromium)

All 10 routes passed across `1280x800`, `1024x768`, `390x844`, `360x800`, and `dark-1280x800` with zero horizontal overflow, zero page errors, zero `(0)` counts, and zero QuizNurse branding:

| Route | HTTP | Canonical | Robots | JSON-LD Valid/Invalid |
|---|---|---|---|---|
| `/` | `200` | `https://www.prepford.com` | `index, follow` | `2 / 0` |
| `/nclex-rn` | `200` | `https://www.prepford.com/nclex-rn` | `index, follow` | `2 / 0` |
| `/nclex-pn` | `200` | `https://www.prepford.com/nclex-pn` | `index, follow` | `2 / 0` |
| `/study-guide` | `200` | `https://www.prepford.com/study-guide` | `index, follow` | `2 / 0` |
| `/pages/subscriptions` | `200` | `https://www.prepford.com/pages/subscriptions` | `index, follow` | `1 / 0` |
| `/pages/faqs` | `200` | `https://www.prepford.com/pages/faqs` | `index, follow` | `2 / 0` |
| `/study-guide/medical-surgical/cardiovascular-disorders` | `200` | `https://www.prepford.com/study-guide/medical-surgical/cardiovascular-disorders` | `index, follow` | `2 / 0` |
| `/study-guide/pharmacology/critical-antidotes` | `200` | `https://www.prepford.com/study-guide/pharmacology/critical-antidotes` | `index, follow` | `2 / 0` |
| `/auth/login` | `200` | None | `noindex, nofollow` | `1 / 0` |
| `/auth/register` | `200` | None | `noindex, nofollow` | `1 / 0` |

## 3. Unauthenticated Security Boundaries

- `GET https://www.prepford.com/api/users/user?fetchtype=current` -> `401`
- `GET https://www.prepford.com/api/nexus/strata/assessment/exam?pathway=invalid` -> `400`
- `GET https://www.prepford.com/api/nexus/strata/learning/subject?pathway=invalid` -> `400`
