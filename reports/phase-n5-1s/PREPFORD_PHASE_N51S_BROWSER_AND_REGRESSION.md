# PrepFord Phase N.5.1-S — Browser & Automated Regression

**Phase:** N.5.1-S  
**Live Target:** `https://www.prepford.com` (`PREPFORD_QA_BASE_URL=https://www.prepford.com`)  
**Local Branch:** `feature/phase-n51r-production-release-closure` (`363b9b9259a023872a7b6cb97c987428c6f4c2ec`)

---

## 1. Live Production Browser QA (`npm run qa:browser`)

- **Total:** `27` | **Passed:** `15` | **Failed:** `8` | **Unexecuted (Skipped):** `4`

| Category | Checks | Result | Notes |
|---|---|---|---|
| Security & Unauth BFF (`SEC-HDR-01`, `BFF-*`) | 7 | **7 PASS** | Security headers + `401`/`403`/`400` enforced |
| Responsive & Basic A11y (`RESP-375`..`RESP-1920`) | 5 | **5 PASS** | `0px` overflow, valid `h1`, labeled buttons |
| Study Hubs (`NCLEX-RN-HUB-01`, `NCLEX-PN-HUB-01`) | 2 | **2 PASS** | `HTTP 200`, pathway-scoped, zero leakage |
| Runtime (`RUNTIME-01`) | 1 | **1 PASS** | `pageErrors=0`, `unexpected5xx=0`, `phaseDHttpsGuard500=0` |
| RN/PN Dashboards (`RN-DASH-01`..`PN-PARITY-01`) | 6 | **6 FAIL** | Timed out waiting for `[data-pathway="NCLEX_RN"]` / `[data-pathway="NCLEX_PN"]` (stale pre-N.5 prod) |
| Flashcards (`NCLEX-RN-FC-01`, `NCLEX-PN-FC-01`) | 2 | **2 FAIL** | Timed out waiting for `Reveal Answer` (stale pre-N.5 prod) |
| Authenticated Journeys (`AUTH-*`) | 4 | **4 SKIP** | Missing 8 QA identity env vars |

Failure screenshots captured under `.tmp-qa/screenshots/`.

---

## 2. Live Production Public Matrix (`npm run qa:matrix`)

- **Total:** `56` | **Passed:** `56` | **Failed:** `0` | **Skipped:** `0`
- **Coverage:** 7 routes (`/`, `/nclex-rn`, `/nclex-pn`, `/study-guide`, `/auth/login`, `/dashboards/nclex-rn`, `/dashboards/nclex-pn`) × 4 viewports (`Mobile 375x812`, `Tablet 768x1024`, `Desktop 1366x768`, `Wide Desktop 1920x1080`) × 2 themes (`light`, `dark`).
- **Navigation Retries:** `0` across all 56 checks.
- **Image Readiness:** `brokenImgs=0` on all 56 checks.

---

## 3. Local Automated Regression Checks

| Command | Result | Comparison vs N.5.1-R Baseline |
|---|---|---|
| `npm test` | **PASS** — `293/293` passed, `0` failed, `0` skipped | 290 core tests + 3 `qa-image-readiness.test.ts` tests matched by `tests/*.test.ts` |
| `npx tsx --test tests/qa-image-readiness.test.ts` | **PASS** — `3/3` passed | Matches 3/3 baseline |
| `npx tsc --noEmit` | **PASS** — Exit `0` | Matches TypeScript pass |
| `npm run lint` | **PASS** — `No ESLint warnings or errors` (Exit `0`) | Matches lint pass |
| `npm run build` | **PASS** — Compiled in `4.7min`; `498/498` static pages generated (Exit `0`) | Matches 498/498 pages |
| `git diff --check` | **PASS** — Exit `0` | Clean |
