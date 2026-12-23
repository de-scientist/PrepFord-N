# PREPFORD — PHASE N.4.5.2 ANSWER PERSISTENCE AND SUBMISSION REPORT

- **Scope:** Stage F3 & F4 — Live answer persistence (`upserts`) and assessment submission verification.
- **Environment:** Local production build (`http://localhost:3097`) connected to `https://explicitbackend.com`.
- **Test Account Category:** RN Free, PN Free.

## Exact Procedure
1. Audited `src/app/api/nexus/strata/assessment/exam/upserts/route.ts` and `src/app/api/nexus/strata/assessment/result/route.ts`.
2. Saved Single Choice and SATA answers in live RN Free (`96d9fee6-58eb-40dd-a6c5-7d0f480cfa0c`) and PN Free (`f452fd25-17dd-4bd5-8fd5-91f3e0561b41`) Exam Mode sessions.
3. Reloaded both exams to verify server-side persistence, tested duplicate-save on already-answered questions, and attempted to reach exam submission.

## Expected Result
- Answers persist to backend with HTTP `200`, survive page reload, do not double-consume on duplicate save, and exam submission completes with accurate results.

## Actual Result
- **Answer Persistence (RN Free & PN Free):**
  - RN Free Q1 & Q2 Single Choice: `POST /api/nexus/strata/assessment/exam/upserts` -> HTTP `200` `{"success":true,"message":"Single Choice Answer Saved Successfully ⚓"}`. Both answers persisted across full page reload.
  - PN Free Q1 Single Choice: `POST /upserts` -> HTTP `200`; persisted across reload.
  - PN Free Q2 SATA: `POST /upserts` returned HTTP `500` (`{"error":"fetch failed"}`), yet Q2 selection persisted on reload.
  - Duplicate-save check: Re-clicking already-saved Q1 option in both RN Free and PN Free fired `0` `/upserts` requests and did not double-consume allowance.
- **Assessment Submission:**
  - **BLOCKED / DEFECT:** In RN Free (`5`-question exam), Q5/5 replaced Next/Submit with `"Subscribe"` (`"You've Reached The End Of The 5 Free Questions"`), so submission could not be executed. In PN Free (`28`-question exam), clicking `Go to question 8` caused the browser webview to hang (60s timeouts), blocking submission.

## Evidence
- `POST /api/nexus/strata/assessment/exam/upserts` `200` responses in RN Free & PN Free.
- Reload persistence verified in both RN Free (`?identifier=96d9fee6-58eb-40dd-a6c5-7d0f480cfa0c`) and PN Free (`?identifier=f452fd25-17dd-4bd5-8fd5-91f3e0561b41`).

## Status
**PARTIALLY BLOCKED** (Answer persistence: Pass with PN Q2 `500` anomaly; Assessment submission: Blocked by `N452-DEF-01` in RN and webview hang in PN).

## Defect References
- `N452-DEF-01`: Missing Submit/Finish button at Q5/5 on 5-question exam in Exam Mode.
- `N452-DEF-09`: `POST /api/nexus/strata/assessment/exam/upserts` returned `500` (`fetch failed`) on PN Q2 SATA despite persistence.

## Remediation
None in this phase; defects documented for targeted remediation.

## Outstanding Dependencies
Fix `N452-DEF-01` (allow submission on completed Free Access / short exams) and re-test live submission + `/api/nexus/strata/assessment/result` verification.
