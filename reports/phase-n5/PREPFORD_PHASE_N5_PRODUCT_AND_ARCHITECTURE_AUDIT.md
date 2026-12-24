# PREPFORD PHASE N.5 — PRODUCT AND ARCHITECTURE AUDIT

**Phase:** N.5 — Learner Experience Redesign, Assessment Interface Modernization, Learning Ecosystem Expansion & API Integrity Remediation  
**Baseline Branch:** `main` (`2abdc077de7a739395d5a84d68f9ed7b3c54016d`)  
**Feature Branch:** `feature/phase-n5-learning-experience-evolution`  
**Backend Boundary:** `ExplicitBackend` (`https://explicitbackend.com`) — read-only, unmodified.

---

## 1. Authoritative Route-to-Component Mapping

| Area | Route Pattern (RN & PN) | Authoritative Component / Handler | Status |
|---|---|---|---|
| Learner Dashboard | `/dashboards/nclex-{rn,pn}` | `src/components/dashboards/learner/FrontendDashboardHub.tsx` | Redesigned & enhanced |
| Workspace Navigation | `/dashboards/nclex-{rn,pn}/layout.tsx` | `PrepFordWorkspaceNav.tsx` + `PrepFordDashboardSidebar.tsx` + `dashboardNavigation.ts` | Preserved & extended |
| Subjects Overview | `/dashboards/nclex-{rn,pn}/vista/learning/subjects/distinct/overview` | `src/components/study/SubjectsOverviewWorkspace.tsx` | Redesigned with `PrepFordSubjectCard` |
| Strata Exams (Subject/Topic) | `/dashboards/nclex-{rn,pn}/vista/assessment/exams/distinct/overview` | `useNominalStrataExams.tsx` -> `/api/nexus/strata/assessment/exam?fetchtype=nominal` | API 400 defect remediated |
| StandAlone Practice | `/dashboards/nclex-{rn,pn}/vista/assessment/standalone` | `src/components/assessments/StandAloneWorkspace.tsx` | Redesigned with direct mode selection |
| Readiness Assessment (RAT) | `/dashboards/nclex-{rn,pn}/vista/assessment/rat` | `src/components/assessments/RatWorkspace.tsx` | Redesigned with RAT mode constraints |
| Computer Adaptive (CAT) | `/dashboards/nclex-{rn,pn}/vista/assessment/cat` | `src/components/assessments/CatWorkspace.tsx` | Redesigned with CAT mode constraints |
| Exam Session Shell | `/web/nclex-{rn,pn}/vista/exam/(layout)/{8 layouts}` | `Navbar.tsx` + `QuestionToolbar.tsx` + `QuestionTypes.tsx` | Branded & diagnostic logs cleaned |
| Flashcards | `/dashboards/nclex-{rn,pn}/vista/study/flashcards` | `src/components/study/FlashcardsWorkspace.tsx` + `/api/learner/flashcards` | Multi-card nav & live mode fixed |
| Study Library | `/dashboards/nclex-{rn,pn}/vista/study/hub` | `src/components/study/StudyLibraryWorkspace.tsx` | Existing & preserved |
| Cheat Sheets | `/dashboards/nclex-{rn,pn}/vista/study/cheat-sheets` | `src/components/study/CheatSheetsWorkspace.tsx` | Implemented |
| Study Schedule | `/dashboards/nclex-{rn,pn}/vista/study/schedule` | `src/components/study/StudyScheduleWorkspace.tsx` | Implemented (local browser persistence) |
| Question of the Day | `/dashboards/nclex-{rn,pn}/vista/study/question-of-the-day` | `src/components/study/QuestionOfTheDayWorkspace.tsx` | Implemented (deterministic) |
| Case Studies | `/dashboards/nclex-{rn,pn}/vista/study/case-studies` | `src/components/study/CaseStudiesWorkspace.tsx` | Implemented (RN 6-step / PN 4-step) |
| Question Types | `/dashboards/nclex-{rn,pn}/vista/study/question-types` | `src/components/study/QuestionTypesWorkspace.tsx` | Implemented |

---

## 2. Key Audit Findings

1. **Nominal Exam API 400 Error (`exam/route.ts`)**: `fetchtype=nominal` fell back to validating `rawIdentifier` as a programme identifier even when `dynamicLearningStrataName=subject` passed a subject UUID.
2. **Flashcard Multi-Card Navigation & Live Deck Mapping**: `FlashcardsWorkspace.tsx` lacked Next/Previous controls, `LiveBackendProvider` mapped `d.title` instead of `d.name`, and live SM-2 rating called a throwing `LiveBackendUnavailableProvider` method.
3. **Production Diagnostic Logging**: `QuestionToolbar.tsx` and exam result/report pages emitted raw `console.log` traces.
4. **Dashboard Preloader**: `DashboardPreloader.tsx` withheld `{children}` on initial SSR/hydration until `requestAnimationFrame`, delaying stylesheet application.
5. **CPR Analyzer**: `git grep -in "cpr" src/` confirmed no CPR Analyzer definition exists in the codebase or backend contracts; documented as requiring product/backend definition rather than fabricated.
