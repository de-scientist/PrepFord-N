# PREPFORD-N — PHASE N.4 BASELINE AUDIT

**Date:** 2026-12-21  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Branch:** `main`  
**Baseline `HEAD`:** `e84b5c4a96eb76eb7e16f0474c197a24eac414ee`

---

## 1. Git & Remote Reconciliation

- `git status --short`: Clean on tracked files; `PREPFORD_N_MASTER_IMPLEMENTATION_COMMIT_AND_BROWSER_VERIFICATION_REPORT.md` present untracked (preserved).
- `.env.local`: Ignored via `.gitignore`, untouched.
- `origin` (`https://github.com/de-scientist/PrepFord-N.git`): `0` ahead / `0` behind `HEAD`.
- `upstream` (`https://github.com/rhenisstate-stack/PrepFord.git`): `0` ahead / `0` behind `HEAD`.

## 2. Baseline Automated Checks

- `npm test` (prior to Phase N.4 edits): `205` passed, `0` failed, `0` skipped.

## 3. Architectural Baseline Findings

1. **Top-to-page icon:** `ScrollToTopButton` (`src/components/common/ScrollToTopButton.tsx`) was mounted in `WebChromeShell.tsx`, `web/(nexus)/layout.tsx`, `nclex-rn/layout.tsx`, `nclex-pn/layout.tsx`, and the 4 excluded dashboard layouts (`ati-teas`, `hesi-a2`, `lpn-nursing`, `rn-nursing`).
2. **Learner Dashboard:** `FrontendDashboardHub.tsx` and `AnalyticsCharts.tsx` used legacy `#142B4A` / `#0F766E` / `bg-slate-900` styling instead of the PrepFord N.4 palette (`#0A6265`, `#193B42`, `#F1F6F4`, `#F5EDE2`, `#D6E9E3`, `#C58B43`), and did not surface backend-provisioned subjects, exams, or a direct AI Tutor entry card.
3. **Exam Sessions:** `CatWorkspace.tsx` and `RatWorkspace.tsx` had a control-flow bug where `if (backendExams !== null)` was nested inside `if (loading)` and `if (providerError)`. `nclex-pn/.../generic/partials/StickyFooter.tsx` had a typo (`VISTA_STRATA_PANEL = "nalex-pn"`). Live exam modals and `FrontendExamRunner.tsx` used inconsistent indigo/pink/yellow styling.
4. **Light Mode:** `globals.css`, `PanelThemeContext.tsx`, `ExamThemeContext.tsx`, and `StudyHubView.tsx` lacked PrepFord N.4 light-mode tokens (`#F1F6F4` surface, `#193B42` text, `#0A6265` deep teal).
5. **Backend Catalogue Integrity:** `fetchBackendPathwayExams` in `src/lib/learner/backendAssessments.ts` called `/api/nexus/strata/assessment/exam?fetchtype=absolute&pathway=...`, which did not filter by `pathway` in `exam/route.ts` and did not paginate. `LiveBackendProvider.listSubjects` and `listCourses` used `fetchtype=relative` without pagination or `fetchtype=distinct` pathway scoping.
