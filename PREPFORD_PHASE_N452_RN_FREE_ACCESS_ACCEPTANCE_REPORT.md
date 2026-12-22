# PREPFORD — PHASE N.4.5.2 RN FREE ACCESS ACCEPTANCE REPORT

- **Scope:** Stage B — Live authenticated RN Free acceptance (B1 Authentication, B2 Catalogue Visibility, B3 Free Access Allowance, B4 Exam Lifecycle).
- **Environment:** Local production build (`http://localhost:3097`, `next start -p 3097`) connected to `https://explicitbackend.com`.
- **Test Account Category:** RN Free (authorized NCLEX-RN unsubscribed learner; authenticated directly by user in browser).

## Exact Procedure
1. Opened `http://localhost:3097/auth?pathway=nclex-rn` and paused for user sign-in.
2. Verified post-login landing, `/dashboards/nclex-rn` navigation, reload persistence, and `/api/users/user?fetchtype=current`.
3. Inspected RN Subjects (`/vista/learning/subjects/distinct/overview`), RN Exams (`/vista/assessment/exams/distinct/overview`), CAT, RAT, and StandAlone catalogues.
4. Launched `Reproductive` (`5` questions, non-public RN exam) at `/web/nclex-rn/vista/exam/generic?mode=Exam&identifier=96d9fee6-58eb-40dd-a6c5-7d0f480cfa0c`.
5. Tested navigation without answering, Q1 & Q2 answer saves, duplicate-save on Q1, page reload persistence, timer behaviour, end-of-exam state, Review Mode, Practice Mode, and Sign-Out.

## Expected Result
- PrepFord branding, RN pathway isolation, full RN catalogue visibility, 10-question Free Access allowance consumed only on accepted answer saves (no double-consumption), answer persistence, exam submission, Review/Tutor modes, and clean sign-out + protected-route denial.

## Actual Result
- **B1 Authentication:** `/auth?pathway=nclex-rn` loaded `200` with PrepFord branding (note: `/auth` lacked visible pathway radio selector unlike `/auth/login?pathway=...`). Sign-in landed on `/#nursing-pathways`. Navigating to `/dashboards/nclex-rn` loaded `200` and persisted across reload. On Sign-Out, `POST /api/auth/logout` returned HTTP `500` and redirected to `/auth/login`; navigating to `/dashboards/nclex-rn` afterward returned `200` rendering an unauthenticated shell while `/api/users/user?fetchtype=current` returned `401`.
- **B2 Catalogue:** 4 RN subjects and 62 RN exams (`1095` questions) visible across Overview, CAT, RAT, and StandAlone with **0 PN-only leakage**. Intermittent `500`s occurred on catalogue APIs (recovered on retry). On StandAlone, filtering by `Free` showed `0 of 62`, and clicking `Launch Practice` on `Subscribed` items triggered a `"Log in to Start NCLEX-RN Exams"` modal.
- **B3 Allowance:** Initial banner: `"Free Access (NCLEX-RN): 5 of 10 free questions available."`, `Remaining : 5`. Navigating Q1 -> Q2 -> Q3 -> Q1 without answering did not fire `/upserts` or decrement allowance. Saving Q1 and Q2 fired `POST /api/nexus/strata/assessment/exam/upserts` (`200`) and incremented `(1 of 10 used)` -> `(2 of 10 used)`; global StandAlone banner updated to `8 of 10 free questions available (2 of 10 used)`. Revisiting and re-clicking Q1 fired `0` `/upserts` calls (no double-consumption).
- **B4 Exam Lifecycle:** Answers persisted across reload (`"Resume Where You Left Last"`), and Exam Mode hid rationales/answers. However, timer reset on reload (`3h 18m 08s` -> `3h 19m 54s`), Q5/5 had **no Submit/Finish button** (replaced by `"Subscribe"` / `"You've Reached The End Of The 5 Free Questions"`), Review Mode (`?mode=Review`) showed red `"✗"` without rationale text, and Practice Mode (`?mode=Practice`) hit initial `403` on `/api/users/user` before `200` on reload without rationales.

## Evidence
- `POST /api/nexus/strata/assessment/exam/upserts` -> `200` `{"success":true,"message":"Single Choice Answer Saved Successfully ⚓"}`.
- Exam URL: `/web/nclex-rn/vista/exam/generic?mode=Exam&identifier=96d9fee6-58eb-40dd-a6c5-7d0f480cfa0c`.
- Screenshot & host-observed origin `http://localhost:3097` verified via `BROWSER_HOST_FACTS`.

## Status
**PARTIALLY BLOCKED / DEFECTS OBSERVED** (B2 Catalogue: Pass; B1/B3/B4: Partial Pass with defects in logout `500`, StandAlone `Launch Practice` auth modal, `5 of 10` banner display, missing Q5/5 Submit button, timer reset on reload, and missing Review/Practice rationales).

## Defect References
- `N452-DEF-01`: Q5/5 in Exam Mode on a 5-question exam replaces Next/Submit with `"Subscribe"` upsell, blocking submission.
- `N452-DEF-02`: `evaluateFreeAccessExamState` / `FreeAccessBanner` displays `5 of 10` on a 5-question exam instead of `10 of 10` / `8 of 10` remaining.
- `N452-DEF-03`: StandAlone `Launch Practice` on `Subscribed` exams triggers unauthenticated modal while signed in.
- `N452-DEF-04`: Exam timer resets to initial duration on full page reload.
- `N452-DEF-05`: `POST /api/auth/logout` returns HTTP `500` from backend; `/dashboards/nclex-rn` renders unauthenticated shell (`200`) instead of redirecting.
- `N452-DEF-06`: Review/Practice modes did not render rationale text for the tested exam.

## Remediation
No speculative code changes made in this acceptance-first phase; defects documented for targeted remediation.

## Outstanding Dependencies
Backend `/api/castoline/auth/logout/sessions/*` `500` fix, backend `freeAllowance` tracking, and targeted frontend fixes for 5-question exam submission, banner remaining count, StandAlone launch guard, and timer persistence.
