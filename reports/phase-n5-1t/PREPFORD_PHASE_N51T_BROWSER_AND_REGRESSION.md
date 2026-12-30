# PrepFord Phase N.5.1-T — Browser and Automated Regression

**Objective:** Execute unit tests, TypeScript check, ESLint, production build, QA image-readiness unit tests, `qa:matrix`, and `qa:browser`.

## Starting Baseline
- Closure branch `363b9b9259a023872a7b6cb97c987428c6f4c2ec` contains image-readiness and navigation-retry improvements in the test harness.

## Actual Execution & Evidence
1. `npm test`: **293/293 PASS** (`fail 0`, `skipped 0`, exit `0`).
2. `npx tsx --test tests/qa-image-readiness.test.ts`: **3/3 PASS** (`D1-IMG-01`, `D1-IMG-02`, `D1-IMG-03`, exit `0`).
3. `npx tsc --noEmit`: **PASS** (exit `0`).
4. `npm run lint`: **PASS** (`0` ESLint warnings or errors, exit `0`).
5. `npm run build`: **PASS** (`498/498` static pages generated, exit `0`).
6. `npm run qa:matrix` against `https://www.prepford.com` (`56` checks: 7 routes x 4 viewports x 2 themes): **Total: 56 | Passed: 25 | Failed: 31** (exit `1`). Failures were `page.goto: Timeout 30000ms exceeded` and `brokenImgs` (`http=null, complete=false, w=0, decode=false` on `/_next/image?...` responses under slow/throttled live production responses).
7. `npm run qa:browser` against `https://www.prepford.com`: **Total: 27 | Passed: 10 | Failed: 13 | Unexecuted/Skipped: 4** (exit `1`).
   - **Passed (10):** `SEC-HDR-01`, `BFF-ISO-01`, `BFF-ISO-02`, `BFF-DIY-01`, `BFF-DOC-01`, `BFF-MED-01`, `BFF-FC-01`, `NCLEX-RN-HUB-01`, `NCLEX-PN-HUB-01`, `RUNTIME-01`.
   - **Failed (13):** `RN-DASH-01` (timeout waiting for `[data-pathway="NCLEX_RN"]` on stale prod), `RN-DASH-02`, `RN-CAT-01`, `RN-WEAK-01` (skipped due to RN dashboard failure), `PN-DASH-01` (timeout waiting for `[data-pathway="NCLEX_PN"]` on stale prod), `PN-PARITY-01` (skipped due to PN dashboard failure), `NCLEX-RN-FC-01`, `NCLEX-PN-FC-01` (click timeout), `RESP-375`, `RESP-430`, `RESP-768`, `RESP-1366`, `RESP-1920` (dashboard/study-hub `main h1` & navigation timeouts on stale prod).
   - **Skipped (4):** `AUTH-RN-FREE-01`, `AUTH-RN-SUB-01`, `AUTH-PN-FREE-01`, `AUTH-PN-SUB-01` (`CONFIGURATION_FAILURE` — missing credentials).

## Status
- **AUTOMATED VERIFIED** (local tests, typecheck, lint, build, image-readiness unit tests).
- **FAIL / BLOCKED** on live production browser runs (`qa:matrix` 25/56, `qa:browser` 10/27) due to stale production deployment, live image/navigation timeouts, and missing QA credentials.

## Remaining Limitations
- Rerun `qa:matrix` and `qa:browser` against `https://www.prepford.com` after `23bb413c252f3f47728207c8683182aaff05f1fd` is deployed.

## Relevant Identifiers
- Tested local source: `363b9b9259a023872a7b6cb97c987428c6f4c2ec` (harness) / `23bb413c252f3f47728207c8683182aaff05f1fd` (app).

## Responsible Owner
- **Vercel Project Operator** (deploy) & **QA Automation Engineer** (re-run post-deploy).
