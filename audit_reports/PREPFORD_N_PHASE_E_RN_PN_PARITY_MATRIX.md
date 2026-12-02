# PREPFORD-N — PHASE E RN/PN PATHWAY PARITY MATRIX

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` (strictly read-only; untouched)
- **Supported Pathways:** `NCLEX_RN` (`/dashboards/nclex-rn`) and `NCLEX_PN` (`/dashboards/nclex-pn`) only
- **Date:** 2026-12-01

---

## 1. Executive Summary

Prior to Phase E, the NCLEX-PN learner dashboard (`src/app/dashboards/nclex-pn/page.tsx`, 1,141 lines) lagged significantly behind the NCLEX-RN dashboard (`src/app/dashboards/nclex-rn/page.tsx`, 1,483 lines): PN lacked the DIY Custom Test builder modal, the `DistinctSubjects` subject-card grid, course-filter pills, Weak-Areas review modal, and CAT status modal. Both RN and PN dashboards also lacked clinically differentiated Client-Needs breakdowns, performance trend charts, Study Hub routes, SM-2 Flashcards routes, and server-side pathway isolation on assessment results.

Phase E established a unified, clinically differentiated learner platform (`src/components/dashboards/learner/LearnerDashboardView.tsx`, `StudyHubView.tsx`, `FlashcardsView.tsx`, `ClientNeedsBreakdown.tsx`, `TrendChart.tsx`) delivering full functional parity between `NCLEX_RN` and `NCLEX_PN` while preserving their distinct NCSBN clinical identities.

---

## 2. Comprehensive RN vs. PN Feature Parity Matrix

| Capability | Pre-Phase E (RN) | Pre-Phase E (PN) | Phase E Status (RN) | Phase E Status (PN) | Changes Made & Verification Evidence |
|---|---|---|---|---|---|
| **Pathway-Aware Dashboard Identity** | Generic greeting; mixed results | Generic greeting; mixed results | **Complete** (`NCLEX_RN` · Registered Nurse) | **Complete** (`NCLEX_PN` · LPN/LVN) | Unified `LearnerDashboardView` + `CLINICAL_PATHWAY_PROFILES` (`src/lib/learner/clinicalPathway.ts`); verified by `PARITY-01` & `DASH-01` |
| **Clinical Judgment Framework** | Not displayed | Not displayed | **Complete** (6-step NCJMM) | **Complete** (4-step PN Safe Practice Cycle) | Distinct RN 6-step NCJMM vs PN 4-step clinical cycle rendered in dashboard; verified by `DASH-01` |
| **Client-Needs Breakdown** | Not displayed | Not displayed | **Complete** (8 RN categories: `MOC`, `SIC`, `HPM`, `PSI`, `BCC`, `PHA`, `RRP`, `PPT`) | **Complete** (8 PN categories: `COC`, `SIC`, `HPM`, `PSI`, `BCC`, `PHT`, `RRP`, `PPA`) | `ClientNeedsBreakdown.tsx` + `computeClientNeedsBreakdown()`; unassessed categories explicitly marked `"Not yet assessed"` (`null`), never `0%`; verified by `DASH-01`, `DASH-02` |
| **Readiness Indicators** | Not displayed (gauge showed `0%` on empty data) | Not displayed (gauge showed `0%` on empty data) | **Complete (Observed Average)** | **Complete (Observed Average)** | `computeReadinessAssessment()` returns `"unavailable"` (`null`) when 0 attempts exist; explicitly discloses that backend CAT logit theta is not yet enabled; verified by `DASH-02` |
| **Performance Trends (`TrendChart`)** | Only on separate `/progress/absolute` page | Only on separate `/progress/absolute` page | **Complete** (Dashboard + `/progress/absolute`) | **Complete** (Dashboard + `/progress/absolute`) | Accessible Recharts `TrendChart.tsx` on dashboard + pathway-scoped `/progress/absolute`; verified by `DASH-03` |
| **Performance Metrics & Progress** | Mixed RN/PN results | Mixed RN/PN results | **Complete (Pathway-Isolated)** | **Complete (Pathway-Isolated)** | `GET /api/nexus/strata/assessment/result` enforces learner session + `pathway=NCLEX_RN` / `NCLEX_PN` filtering; verified by `ISO-01`, `ISO-02`, `ISO-03` |
| **Exam History & Reports** | Mixed RN/PN results | Mixed RN/PN results | **Complete (Pathway-Isolated)** | **Complete (Pathway-Isolated)** | Both `nclex-rn` and `nclex-pn` `reports/relative` and `progress/absolute` pass canonical `pathway` to `useRelativeStrataAssessmentResults` |
| **Course & Subject Navigation** | Course grid + pills + `DistinctSubjects` | Older horizontal scroller; no `DistinctSubjects` | **Complete** | **Complete** | Full course grid, filter pills, and `DistinctSubjects` restored for PN alongside RN |
| **Weak-Area Review & Recommendations** | Modal + Focus Areas (unscoped) | Missing modal & Focus Areas | **Complete (Pathway-Scoped)** | **Complete (Pathway-Scoped)** | Weak Subjects modal + Focus Areas + `buildStudyRecommendations()` (strictly derived from `<75%` real subject scores); verified by `DASH-03` |
| **DIY Custom Test Launcher** | Present (`DiyExamCreationModal`) | **Missing** | **Complete & Server-Validated** | **Complete & Server-Validated** | Enabled for PN via `LearnerDashboardView` + `DistinctSubjects`; BFF `POST /api/nexus/strata/assessment/exam/diy` enforces auth, pathway allowlist, mode/count bounds, and backend subscription gates (`LAUNCH-01`) |
| **Standard Practice Exam Launcher** | Present | Present | **Complete** | **Complete** | Linked directly to pathway-authoritative Assessment GUID (`NCLEX_RN`: `1068be22-...`, `NCLEX_PN`: `c517e71d-...`) |
| **CAT Examination Launcher** | Coming-soon modal | **Missing** | **Honest Unavailable State** | **Honest Unavailable State** | Backend Castoline `.NET` API does not expose a CAT IRT endpoint; both RN and PN show an honest status modal with direct fallback to DIY Custom Test |
| **Study Hub & Guides** | Missing inside dashboard | Missing inside dashboard | **Complete** (`/dashboards/nclex-rn/vista/study/hub`) | **Complete** (`/dashboards/nclex-pn/vista/study/hub`) | `StudyHubView.tsx` + `DocumentViewerModal.tsx` + sidebar links; combines 7-domain curated clinical guides with protected backend Strata documents (`STUDY-01`, `STUDY-02`) |
| **SM-2 Flashcards** | Missing | Missing | **Complete (In-Session SM-2; Backend Persistence Pending)** | **Complete (In-Session SM-2; Backend Persistence Pending)** | `FlashcardsView.tsx` + `sm2Scheduler.ts` + `/api/learner/flashcards`; exact PrepFord SM-2 algorithm verified (`SM2-01..03`), honest `501` persistence disclosure |

---

## 3. Intentional Clinical Differences Preserved

RN and PN are **not** identical copies. The following clinical distinctions are intentionally enforced:
1. **NCSBN Client-Needs Taxonomy:** RN uses `Management of Care (MOC, 15–21%)` and `Pharmacological and Parenteral Therapies (PHA, 13–19%)`; PN uses `Coordinated Care (COC, 18–24%)` and `Pharmacological Therapies (PHT, 10–16%)`.
2. **Clinical Judgment Framework:** RN renders the 6-step NCSBN Clinical Judgment Measurement Model (NCJMM); PN renders the 4-step PN Focused Data Collection & Escalation cycle.
3. **Authoritative Backend Identifiers:** RN binds to Program `8` (`712cb755-...`), Assessment `7` (`1068be22-...`), Course `30` (`7efd419d-...`); PN binds to Program `7` (`f003919e-...`), Assessment `6` (`c517e71d-...`), Course `40` (`6be437ca-...`).
4. **Visual Identity & Pathway Badges:** Distinct header gradients and licensure badges prevent learners from mistaking one pathway for the other.
