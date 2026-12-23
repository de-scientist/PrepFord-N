# PREPFORD-N — PHASE N.4.3 CATALOGUE VISIBILITY REPORT

**Scope:** Workstream C — Subject & Exam Catalogue Discovery for Unsubscribed Learners and RN/PN Isolation  
**Date:** 2026-12-22  
**Environment:** Local Repository (`C:\Users\gitau\Documents\PrepFord-N`)  
**Branch / Base Commit:** `feature/phase-n43-free-access-entitlements` (from `6654d1576d1cb2cb288454416eb3b085f6aa1fdf`)  
**Final Status:** **PASS (Code & BFF Isolation Verified; Live Browser Acceptance Pending Subscribed/Free Auth)**

---

## 1. Catalogue Visibility & Pathway Isolation

- **No subscription blanket filter:** Unsubscribed learners can view all subjects and exams in their pathway across `distinct/overview`, `absolute/overview`, `cat`, `rat`, and `standalone`.
- **Authoritative identifiers preserved:**
  - NCLEX-RN: Program ID `8` (`712cb755-999e-4e87-a6a9-b1cdcf67cda2`), Assessment ID `7` (`1068be22-8f41-444e-b794-d504752a1018`), Primary Course ID `30` (`7efd419d-8d87-4bd3-b765-08b8acbaa65c`).
  - NCLEX-PN: Program ID `7` (`f003919e-7865-4219-9948-559bc1b82d53`), Assessment ID `6` (`c517e71d-f2d6-43ad-b495-9449aa2ed163`), Primary Course ID `40` (`6be437ca-8cc9-4908-bb67-bbe3392a793d`).
- **BFF & Hook Remediation (`N42-DEF-01` & `N42-DEF-02`):**
  - `src/app/api/nexus/strata/learning/subject/route.ts` (`fetchtype=absolute`) now accepts `?pathway=NCLEX_RN|NCLEX_PN`, rejects invalid pathways with HTTP 400, filters by `courseGuidId`/`courseId` and opposite-pathway NCLEX labels, and reconciles `skewTotal` / `skewTotalPages`.
  - `src/app/api/nexus/strata/assessment/exam/route.ts` (`fetchtype=absolute` & `distinct`) excludes opposite-pathway NCLEX labels and reconciles `skewTotal` / `skewTotalPages`.
  - `useAbsoluteStrataSubjects` and `useAbsoluteStrataExams` accept `pathway` and all 8 RN/PN `absolute/overview` and `absolute/outline` pages pass their respective pathway.
