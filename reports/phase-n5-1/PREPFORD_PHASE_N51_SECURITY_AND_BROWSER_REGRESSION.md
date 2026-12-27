# PREPFORD PHASE N.5.1 — SECURITY AND BROWSER REGRESSION

**Date:** 2026-12-27  
**Classification:** **PASS (LOCAL PRODUCTION & SECURITY); PARTIAL (LIVE PRODUCTION)**

---

## 1. Automated Code & Build Gates

| Gate | Command | Exit Code | Result |
|---|---|---|---|
| Diff Hygiene | `git diff --check` | `0` | Clean |
| TypeScript | `npx tsc --noEmit` | `0` | 0 errors |
| ESLint | `npm run lint` | `0` | 0 warnings, 0 errors |
| Unit Tests | `npm test` | `0` | **290/290 passed**, 0 failed, 0 skipped |
| Production Build | `npm run build` | `0` | **498/498 static pages** generated |

## 2. Security Regression (`npm run qa:browser`)

All 7 security checks passed on **both** local production (`http://127.0.0.1:3099`) and live production (`https://www.prepford.com`):

| Check | Local (`127.0.0.1:3099`) | Live (`www.prepford.com`) | Observed Response |
|---|---|---|---|
| `SEC-HDR-01` | `PASS` | `PASS` | `status=200`, `X-Frame-Options=DENY`, `X-Content-Type-Options=nosniff`, `Referrer-Policy=strict-origin-when-cross-origin` |
| `BFF-ISO-01` | `PASS` | `PASS` | `HTTP 401` |
| `BFF-ISO-02` | `PASS` | `PASS` | `HTTP 403` (`ATI_TEAS`) |
| `BFF-DIY-01` | `PASS` | `PASS` | `HTTP 401` |
| `BFF-DOC-01` | `PASS` | `PASS` | `HTTP 401` |
| `BFF-MED-01` | `PASS` | `PASS` | `HTTP 400` |
| `BFF-FC-01` | `PASS` | `PASS` | `HTTP 401` |

## 3. Public Browser Matrix (`npm run qa:matrix`, 7 routes × 4 viewports × 2 themes = 56 checks)

- **Local Production (`http://127.0.0.1:3099`):** **56/56 PASS**, 0 failed (`overflow=0px`, `brokenImgs=0`, `pageErrors=0`, `5xx=0`).
- **Live Production (`https://www.prepford.com`):** **35/56 PASS, 21 FAIL**:
  - 19 failures were `brokenImgs=1..5` (lazy-loaded images `complete: false` within the 3000ms scroll-and-settle window over remote network; direct HTTP checks confirmed `200 OK` on `/_next/image?...` for `prepford-ehr-unfolding-case.png`, `avatar-female-1.png`, and `avatar-neutral.png`).
  - 2 failures were transient 30s `domcontentloaded` timeouts on `/nclex-pn` and `/study-guide` in `Wide Desktop | light` (both passed in `Wide Desktop | dark`).
  - All completed live checks had `5xx=0`, `pageErrors=0`, `overflow=0px`, `legacy=""`, `canonical=true`.

## 4. Browser QA (`npm run qa:browser`, 27 checks)

- **Local Production (`http://127.0.0.1:3099`):** **23 PASS, 0 FAIL, 4 SKIP** (`AUTH-*` missing env vars).
- **Live Production (`https://www.prepford.com`):** **15 PASS, 8 FAIL, 4 SKIP** — the 8 failures (`RN-DASH-*`, `PN-DASH-*`, `NCLEX-RN-FC-01`, `NCLEX-PN-FC-01`) reflect that `https://www.prepford.com` is serving the pre-N.5 build (`Age: 323434`s).
