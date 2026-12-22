# PREPFORD — PHASE N.4.5 GLOBAL SEARCH EXAM ROUTING REPORT

**Date:** 2026-12-22  
**Workstream:** F — Fix Global Search Exam Routing

---

## 1. Root Cause

Global Search (`SeekModal` / `SeekResultCard` / `seekBrandConfig.ts`) routed exam and question results to `/web/{nclex-rn|nclex-pn}/vista/exam/generic`. While the route itself was the PrepFord Next.js route group, two defects caused it to present Qlex/Castoline branding and incomplete scope/pathway resolution:
1. All 16 `UpperStickyNavBar.tsx` files across the 8 RN and 8 PN exam layouts (`generic`, `atlas`, `cascade`, `classic`, `glacial`, `orbit`, `pulse`, `zen`) rendered `/logo/logo.png` and `/logo/logo-dark.png` (legacy Qlex/Castoline logo) instead of `/prepford-logo.png`.
2. `src/app/web/(livexams)/nclex-rn/includes/footer/Footer.tsx` and `nclex-pn/includes/footer/Footer.tsx` displayed `Castoline`, and `src/app/web/(livexams)/partials/auth/AlertModal.tsx` used Qlex `bg-indigo-600` styling.
3. `seekBrandConfig.ts` `resolveSeekDashboard` did not consult `resolveNclexPathway` on `segment`/`programName`, and `buildSeekHref` omitted `assessment` and `diy_exam` scopes.

## 2. Remediation Implemented

1. **`src/components/search/seekBrandConfig.ts`:**
   - Enhanced `resolveSeekDashboard` to use `resolveNclexPathway(item.segment, "program")` and `resolveNclexPathway(item.programName, "program")` before text fallback (`nclex-pn`, `practical nurse`, `lpn`).
   - Added `assessment` and `diy_exam` route resolution in `buildSeekHref`.
2. **All 16 Exam Layout Navbars (`src/app/web/(livexams)/nclex-{rn,pn}/vista/exam/(layout)/*/partials/UpperStickyNavBar.tsx`):**
   - Replaced `/logo/logo.png` and `/logo/logo-dark.png` with `/prepford-logo.png`.
3. **Exam Shell Footer & Auth Prompt (`Footer.tsx`, `AlertModal.tsx`):**
   - Replaced `Castoline` with `PrepFord NCLEX` in RN/PN livexam footers and updated `AuthRequiredModal` to PrepFord `#0A6265` / `#193B42` branding.

## 3. Verification Status

- **Implemented:** Yes.
- **Automated-test verified:** Yes (`tests/phase-n4-5-remediation.test.ts` and `tests/shared-global-search.test.ts`).
- **Locally browser verified:** Pending final production-mode Playwright run.
- **Authenticated browser verified:** Blocked (requires authorized RN/PN test accounts).
- **Production verified:** Not applicable.
