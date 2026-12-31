# PREPFORD PHASE N.5.1-X — ACADEMIC BRANDING AUDIT REPORT

**Date:** 2026-12-31  
**Product:** PrepFord (`https://www.prepford.com`)  
**Scope:** Priority-zero Vista PN generic exam runner, all 16 RN/PN exam runner layouts, subject pages, and academic/study workspaces  

---

## 1. Priority-Zero Issue: `/web/nclex-pn/vista/exam/generic`

**Affected URL:**  
`https://www.prepford.com/web/nclex-pn/vista/exam/generic?mode=Exam&identifier=3046b0d5-7254-4c57-8c2c-33e29391970c`

### Investigation Findings
- **Source & Shared Components Traced:**
  - `src/app/web/(livexams)/nclex-pn/layout.tsx`
  - `src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/layout.tsx`
  - `src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/page.tsx`
  - `src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/partials/{UpperStickyNavBar,StickyNavBar,LowerStickyNavBar,NonStickyNavBar,StickyFooter,ExamThemeDropdown}.tsx`
  - `src/lib/contexts/web/assessment/theme/ExamThemeContext.tsx`
  - `src/lib/config/config.ts`
  - `public/prepford-logo.png`, `public/prepford-logo.jpg`, `public/favicon-logo.jpg`, `public/favicon-32x32.png`, `public/logo/logo.png`
- **Before/After State:**
  - Phase N.5.1-W (`82c39cd`) had already updated `UpperStickyNavBar.tsx` to use `/prepford-logo.png`, `alt="PrepFord NCLEX logo"`, `{APP_NAME}` (`PrepFord NCLEX`), and the `NCLEX-PN` badge, and added `src/app/web/(livexams)/nclex-pn/layout.tsx` (`NCLEX-PN Exam Session`).
  - Live browser inspection of `https://www.prepford.com/web/nclex-pn/vista/exam/generic?mode=Exam&identifier=3046b0d5-7254-4c57-8c2c-33e29391970c` confirmed **0 Qlex references** in visible text, HTML, attributes, meta tags, or image URLs, and confirmed `PrepFord NCLEX` + `NCLEX-PN` badge + `/prepford-logo.png` are rendered.
  - Note: In the unauthenticated state, the live page returns HTTP 401 for the session/exam APIs and displays `"Unauthorized: Active learner session credentials are required."` Interactive question delivery and answer choices require an authenticated learner session.

---

## 2. Comprehensive Academic & Exam Surface Audit

### 2.1 Exam Runners Inspected (16 Variants: 8 RN + 8 PN)
All 8 layouts (`atlas`, `cascade`, `classic`, `generic`, `glacial`, `orbit`, `pulse`, `zen`) for both `nclex-rn` and `nclex-pn` under `src/app/web/(livexams)/{nclex-rn,nclex-pn}/vista/exam/(layout)/*`:
- Zero `Qlex` or `Castoline` strings in any layout or partial.
- Zero legacy `/logo/logo.png` or `/logo/logo-dark.png` references.
- Zero Qlex-derived hex colors (`#BABBFF`, `#4A6CF7`, `#4F46E5`, `#6366F1`, `#C7FFF2`, `#CEE4FF`, `#E2DBFF`, `#FFFCE6`, `#FFECAD`, `#E1F6E7`, `#D6E4FF`, `#F0EBFB`).
- `Exam`/`Review`/`Tutor` mode handling and free-access 10-question guardrails (`FreeAccessBanner`, `FreeAccessExhaustedCard`) preserved.

### 2.2 Subject & Assessment Pages Inspected
- `src/app/dashboards/{nclex-rn,nclex-pn}/vista/learning/subjects/{distinct,absolute}/{overview,outline}/page.tsx`
- `src/app/dashboards/{nclex-rn,nclex-pn}/vista/assessment/{cat,rat,standalone}/page.tsx`
- `src/app/dashboards/{nclex-rn,nclex-pn}/vista/assessment/exams/{distinct,absolute}/{overview,outline}/page.tsx`
- `src/app/dashboards/{nclex-rn,nclex-pn}/vista/assessment/exams/progress/absolute/page.tsx`
- `src/app/dashboards/{nclex-rn,nclex-pn}/vista/assessment/exams/{results,reports}/**`
- `src/components/study/SubjectsOverviewWorkspace.tsx`

### 2.3 Study Workspaces & Customer-Facing Remediation
Two customer-facing legacy `Castoline` brand leaks were identified and remediated in shared learner components:
1. `src/components/dashboards/learner/FlashcardsView.tsx`
   - **Before:** Displayed `"requires the hosted Castoline .NET endpoint POST /api/castoline/strata/study/flashcards/review, which is not yet deployed."`
   - **After:** Replaced with `"Cross-device review persistence will sync automatically once the PrepFord backend review service is enabled."` and removed unused `missingContract` state.
2. `src/components/dashboards/learner/StudyHubView.tsx`
   - **Before:** Displayed `"Served through the authenticated, pathway-isolated Castoline Strata document proxy."`
   - **After:** Replaced with `"Served through the authenticated, pathway-isolated PrepFord document proxy."`

### 2.4 Remaining Branding Exceptions / Notes
- Legacy excluded route directories (`ati-teas`, `hesi-a2`, `lpn-nursing`, `rn-nursing`) still contain `/logo/logo-dark.png` and `#4f46e5` in their unreached templates; they are blocked at runtime by `isExcludedNonNclexPath` in `src/middleware.ts`.
- Internal BFF routes (`src/app/api/**`) and backend-facing comments retain `/api/castoline/...` paths to preserve ExplicitBackend contracts.
- In `LowerStickyNavBar.tsx` across exam runners, the `Quick Reference` modal contains existing placeholder copy (`"Your reference sheet content goes here. Wire up to your reference data source."`), which is non-branded and left intact to avoid altering exam tool behaviour.

---

## 3. Regression Coverage Added

Added `tests/phase-n51x-academic-branding.test.ts` with 3 new tests (`N51X-VISTA-01`, `N51X-EXAM-02`, `N51X-ACADEMIC-03`) covering:
- The priority-zero `/web/nclex-pn/vista/exam/generic` route, layout, and metadata.
- All 16 RN/PN exam runner layout partial directories.
- All active RN/PN dashboard `vista/` routes and shared `study/`, `assessments/`, and `dashboards/learner/` components.
