# PREPFORD — PHASE N.4.5.2 PN FREE ACCESS ACCEPTANCE REPORT

- **Scope:** Stage D — Live authenticated PN Free acceptance (D1 Authentication, D2 Catalogue Visibility, D3 Free Access Allowance, D4 Exam Lifecycle).
- **Environment:** Local production build (`http://localhost:3097`) connected to `https://explicitbackend.com`.
- **Test Account Category:** PN Free (authorized NCLEX-PN unsubscribed learner; authenticated directly by user in browser).

## Exact Procedure
1. Opened `http://localhost:3097/auth/login?pathway=NCLEX_PN` and paused for user sign-in.
2. Verified post-login landing on `/dashboards/nclex-pn`, reload persistence, and `/api/users/user?fetchtype=current`.
3. Inspected PN Subjects (`/vista/learning/subjects/distinct/overview`), PN Exams (`/vista/assessment/exams/distinct/overview`), CAT, RAT, and StandAlone catalogues.
4. Launched `Moderate Level,` (`28` questions, non-public PN exam) at `/web/nclex-pn/vista/exam/generic?mode=Exam&identifier=f452fd25-17dd-4bd5-8fd5-91f3e0561b41`.
5. Tested navigation without answering, Q1 (Single Choice) and Q2 (SATA) answer saves, duplicate-save on Q1, page reload persistence, timer behaviour, and Q8 navigation.

## Expected Result
- PrepFord branding, PN pathway isolation, full PN catalogue visibility, 10-question Free Access allowance consumed only on accepted answer saves (no double-consumption), answer persistence, exam submission, Review/Tutor modes, and clean sign-out.

## Actual Result
- **D1 Authentication:** `/auth/login?pathway=NCLEX_PN` loaded `200` with PrepFord NCLEX branding and `NCLEX-PN` selected. Sign-in landed directly on `/dashboards/nclex-pn` (`200`) and persisted across reload.
- **D2 Catalogue:** 3 PN subjects and 388 PN exams (`7714` questions, 5 pages) visible across Overview, CAT, RAT, and StandAlone with **0 RN-only leakage** (`rnMatches: []`). Intermittent `500`s occurred on `assessment/exam`, `assessment/result`, `learning/subject`, and `dominion/subscription/package`. On StandAlone, clicking `Launch Practice` triggered RSC fetches without navigating; launching via Exams Overview -> `Start Exam` -> `Exam Mode` succeeded.
- **D3 Allowance:** Initial banner: `"Free Access (NCLEX-PN): 10 of 10 free questions available (full exam has 28 questions)."`, `Question 1 / 10`. Navigating Q1 -> Q2 -> Q1 without answering triggered `0` `/upserts` calls. Saving Q1 (`200`) updated banner to `9 of 10` (`1 of 10 used`) and pagination to `Question 1 / 9`. Saving Q2 SATA returned `500` (`{"error":"fetch failed"}`) on `/upserts` yet updated UI to `8 of 10` (`2 of 10 used`) and persisted on server after reload. Re-clicking Q1 fired `0` `/upserts` calls (no double-consumption).
- **D4 Exam Lifecycle:** Both Q1 and Q2 answers persisted after reload; Exam Mode hid rationales (`q1HasRationale: false`, `q2HasRationale: false`). Timer ticked down (`41h 38m 59s` -> `41h 38m 56s`) but reset upward on reload (`~41h 37m 54s` -> `~41h 38m 59s`). Clicking `Go to question 8` caused the AUIT webview to hang (4 consecutive 60s timeouts), blocking end-of-exam submission, `?mode=Review`, `?mode=Practice`, and PN sign-out.

## Evidence
- `POST /api/nexus/strata/assessment/exam/upserts` (Q1) -> `200` `{"success":true,"message":"Single Choice Answer Saved Successfully ⚓"}`.
- Exam URL: `/web/nclex-pn/vista/exam/generic?mode=Exam&identifier=f452fd25-17dd-4bd5-8fd5-91f3e0561b41`.
- Host-observed origin `http://localhost:3097` verified via `BROWSER_HOST_FACTS`.

## Status
**PARTIALLY BLOCKED** (D1/D2/D3/D4 partial pass; end-of-exam submission, Review, Practice, and Sign-Out blocked by webview hang on Q8 navigation).

## Defect References
- `N452-DEF-04`: Timer resets on full page reload.
- `N452-DEF-08`: `capFreeAccessQuestions` shrinks visible question count (`10 -> 9 -> 8`) as answers are saved, causing pagination shift (`Question 1 / 10` -> `Question 1 / 9`).
- `N452-DEF-09`: `POST /api/nexus/strata/assessment/exam/upserts` for Q2 SATA returned HTTP `500` (`fetch failed`) despite server-side persistence on reload.

## Remediation
No speculative code changes made; defects documented for targeted remediation.

## Outstanding Dependencies
Re-test PN exam submission, Review Mode, Practice Mode, and Sign-Out in a fresh browser session.
