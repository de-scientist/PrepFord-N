# PrepFord Phase N.5.1-T — Sixteen Exam Layout Acceptance

**Objective:** Verify all 16 RN and PN exam layouts (`/web/nclex-{rn,pn}/vista/exam/{layout}`) against build output and live production.

## Starting Baseline
- Eight layouts (`atlas`, `cascade`, `classic`, `generic`, `glacial`, `orbit`, `pulse`, `zen`) for both `nclex-rn` and `nclex-pn`.

## Actual Execution
1. Verified `npm run build` generated all 16 static pages (`/web/nclex-rn/vista/exam/*` and `/web/nclex-pn/vista/exam/*`) within the `498/498` build output.
2. Probed all 16 routes on `https://www.prepford.com` via `Invoke-WebRequest -MaximumRedirection 0`.
3. Interactive authenticated exam-mode checks (timer, answer persistence, submission, results, non-disclosure) were NOT executed due to stale production deployment and unprovisioned QA credentials.

## Evidence
- **Build verification (`npm run build`):** All 16 routes generated (`○ Static`).
- **Live HTTP probe (`https://www.prepford.com`):**
  - RN (`atlas`, `cascade`, `classic`, `generic`, `glacial`, `orbit`, `pulse`, `zen`): 8/8 returned HTTP `200` (on pre-N.5 production).
  - PN (`atlas`, `cascade`, `classic`, `generic`, `glacial`, `orbit`, `pulse`, `zen`): 8/8 returned HTTP `200` (on pre-N.5 production).

## Status
- **AUTOMATED VERIFIED** (build generation of all 16 pages).
- **HTTP 200 ONLY** on pre-N.5 production; **BLOCKED / NOT EXECUTED** for live N.5 interactive exam acceptance.

## Remaining Limitations
- HTTP `200` on stale production does not verify interactive exam behavior, answer persistence, timer controls, submission, or non-disclosure on the approved N.5 commit.

## Relevant Identifiers
- Approved release SHA: `23bb413c252f3f47728207c8683182aaff05f1fd`

## Responsible Owner
- **Vercel Project Operator** (deploy N.5) & **Project Administrator** (provision QA identities) -> **QA Automation Engineer**.
