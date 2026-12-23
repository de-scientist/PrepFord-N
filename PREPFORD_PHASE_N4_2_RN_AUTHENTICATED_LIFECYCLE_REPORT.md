# PREPFORD-N — PHASE N.4.2 RN AUTHENTICATED LIFECYCLE REPORT

**Date:** 2026-12-21 / 2026-12-22  
**Environment:** Production (`https://www.prepford.com`)  
**Account:** User-authenticated RN learner (`machokombo`, `Current Plan: Free Access`)  
**Final Gate Status:** **PARTIAL / FAIL (Defects Discovered; Subscribed Exam Lifecycle Blocked on Free Plan)**

---

## 1. Verified Capabilities

- **Entry & Identity (`/dashboards/nclex-rn`):** HTTP `200`, authenticated as `machokombo` (`MA`), `NCLEX-RN Pathway` displayed, zero tokens/cookies/secrets exposed. Dashboard cards loaded `RN Licensure Track Subjects` (`View All (4)`) and `RN Licensure Track Examinations` (4 preview cards). Footer `Help & FAQs` and floating `Support` button had zero overlap.
- **Exam Catalogue Search & Pagination (`/vista/assessment/exams/absolute/overview`):** Loaded `5 of 2126` on page 1, paginated to page 2 (`7 of 2126`), searched `Respiratory` (`2 of 2126`), sorted by Name.
- **Exam Session Shell & Timer (`/web/nclex-rn/vista/exam/generic`):** `GET /api/nexus/strata/assessment/exam?fetchtype=live` and `POST /api/nexus/strata/assessment/exam/upserts` returned HTTP `200`, and the timer counted down from `3h 20m 00s`.

## 2. Defects & Blockers Discovered

1. **N42-DEF-01 (FAIL):** `/dashboards/nclex-rn/vista/learning/subjects/distinct/overview` and `/dashboards/nclex-rn/vista/assessment/exams/distinct/overview` failed with HTTP `400` (`Missing Parent Identifier`) when navigated without `?identifier=...`. *(Remediated locally, uncommitted).*
2. **N42-DEF-02 (FAIL):** Cross-pathway PN leakage in RN views: `/subjects/absolute/overview` showed 3 `NCLEX PN` subjects (`Segment ATI_TEAS`), `/exams/absolute/overview` returned 12 `NCLEX PN-Practice Exam` entries on search, and `/cat`, `/rat`, `/standalone` leaked 5 `NCLEX PN-Readiness Assessment Test-1..5` cards. *(Partially remediated locally in `exam/route.ts` & `backendAssessments.ts`, uncommitted).*
3. **N42-DEF-03 (BLOCKED/FAIL):** Active Exam Mode (`Respiratory` in `Practice`/`Exam` and `Visual and Auditory` in `Exam`) rendered **`0 Questions`** and **`Neither Sections Nor Questions Are Available`**, preventing question answering, refresh persistence, submission, scoring, and Review/Tutor verification on the `Free Access` account.
4. **N42-DEF-04 (FAIL):** Clicking `Launch CAT` opened a contradictory modal (`You're Subscribed To LPN Nursing Exams` + `✓ Subscribed: RN Nursing Exams` + HTTP `404` on `/dashboards/lpn-nursing`). *(Remediated locally in `useExamAccessGuard.tsx`, uncommitted).*
5. **N42-DEF-05 (FAIL):** `/vista/assessment/exams/reports/absolute` showed `0 Total Reports` (`No Reports Found`) yet rendered `Page 1 of 17` with `Next` enabled, occluded pagination buttons, nested `<main>`, and placeholder copy (`Boltzmann Brain Problem...`).
