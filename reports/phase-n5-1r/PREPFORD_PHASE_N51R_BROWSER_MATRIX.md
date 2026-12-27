# PrepFord Phase N.5.1-R — Browser Matrix & Production QA

**Phase:** N.5.1-R  
**Target:** `https://www.prepford.com` (`PREPFORD_QA_BASE_URL=https://www.prepford.com`)  
**Status:** **FAILED** (Production is serving pre-N.5 build; live network/image-optimization latency also surfaced)

---

## 1. `npm run qa:browser` Results (`https://www.prepford.com`)

- **Total:** 27 | **Passed:** 15 | **Failed:** 8 | **Unexecuted (Skipped):** 4

| Category | Checks | Result | Notes |
|---|---|---|---|
| Public Security & BFF Isolation (`SEC-HDR-01`, `BFF-*`) | 7 | 7 PASS | `200` + security headers; `401`/`403`/`400` enforced |
| Responsive & Basic A11y (`RESP-375`..`RESP-1920`) | 5 | 5 PASS | `0px` horizontal overflow, valid `h1`, labeled buttons |
| Study Hubs (`NCLEX-RN-HUB-01`, `NCLEX-PN-HUB-01`) | 2 | 2 PASS | `HTTP 200`, pathway-scoped, zero leakage |
| Runtime (`RUNTIME-01`) | 1 | 1 PASS | `pageErrors=0`, `unexpected5xx=0`, `phaseDHttpsGuard500=0` |
| RN/PN Dashboards (`RN-DASH-01`..`PN-PARITY-01`) | 6 | 6 FAIL | Timed out waiting for `[data-pathway="NCLEX_RN"]` / `[data-pathway="NCLEX_PN"]` (stale pre-N.5 deployment) |
| Flashcards (`NCLEX-RN-FC-01`, `NCLEX-PN-FC-01`) | 2 | 2 FAIL | Timed out waiting for `Reveal Answer` (stale pre-N.5 deployment) |
| Authenticated Journeys (`AUTH-*`) | 4 | 4 SKIP | Missing 8 QA identity env vars |

---

## 2. `npm run qa:matrix` Results (`https://www.prepford.com`)

56 checks across 7 routes (`/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/auth/login`, `/dashboards/nclex-rn`, `/dashboards/nclex-pn`) × 4 viewports (`Mobile 375x812`, `Tablet 768x1024`, `Desktop 1366x768`, `Wide Desktop 1920x1080`) × 2 themes (`light`, `dark`):

- **Baseline run (pre-harness-update):** **Total: 56 | Passed: 47 | Failed: 9**
  - All 9 failures were `brokenImgs=2..4` on `/` (5) and `/nclex-pn` (4); 0 navigation timeouts; 0 `5xx`; 0 `pageErrors`; `0px` overflow.
- **Post-harness-update run (with `tests/qa/image-readiness.ts` + bounded navigation retry):** **Total: 56 | Passed: 38 | Failed: 18**
  - 3 failures were transient `net::ERR_TIMED_OUT` on `Tablet | dark` (`/auth/login`, `/dashboards/nclex-rn`, `/dashboards/nclex-pn`).
  - 2 routes recovered via bounded `navRetries=1` (`/nclex-rn | Mobile | dark`, `/nclex-pn | Tablet | light`).
  - Remaining failures were cold-cache / slow `/_next/image` responses (`http=null` or `http=200, complete=false` within 8s), with full image URL and decode state captured.
  - All 7 routes passed `Wide Desktop | dark` (7/7) and `Mobile | light` (7/7) with `brokenImgs=0`.
