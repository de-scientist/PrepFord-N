# PREPFORD — PHASE N.4.5.1 GLOBAL SEARCH ROUTING REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements` (`abe2dd3`)

---

## 1. Observed Behavior

- **Unauthenticated browser verification (`http://localhost:3096`):**
  - Clicking `Search` in `PrepFordWorkspaceNav` on `/dashboards/nclex-rn` and `/dashboards/nclex-pn` opens `SeekModal`.
  - `/api/seek?fetchtype=history` returns `200`.
  - Modal renders `"Kindly Sign In for Better Search Experience"` and dismisses cleanly on `Escape`.
- **Routing contract (`src/components/search/seekBrandConfig.ts`):**
  - `buildSeekHref` maps `assessment` -> `/dashboards/${dash}/vista/assessment/exams/distinct/overview?identifier=${id}`, `exam` -> `/web/${dash}/vista/exam/generic?mode=${mode}&identifier=${id}`, `diy_exam` -> `/web/${dash}/vista/exam/generic?mode=${mode}&diyidentifier=${id}`, and `question` -> `/web/${dash}/vista/exam/generic?mode=${mode}&identifier=${examGuidId}&target=${id}`.
  - `resolveSeekDashboard` resolves `nclex-rn` vs `nclex-pn` using `resolveNclexPathway` on `segment`, `programName`, and `name`.

## 2. Verification Classification

- **Implemented:** Yes (`seekBrandConfig.ts`, `SeekModal.tsx`, `SeekResultCard.tsx`).
- **Automated-test verified:** Yes (`Shared Global Search` tests + `tests/phase-n4-5-remediation.test.ts` in `npm test`, 243/243).
- **Browser verified:** Partial — modal open, history API (`200`), unauthenticated prompt, and `Escape` dismissal verified on `http://localhost:3096`.
- **Authenticated verified:** **BLOCKED** — actual RN and PN result-click navigation (`Search -> result click -> resulting URL -> assessment load`) requires authorized RN and PN test accounts.
- **Backend verified:** **BLOCKED** (authenticated `/api/seek` search results).
- **Production verified:** Not deployed.
- **Blocked:** Authenticated RN global-search result navigation; authenticated PN global-search result navigation.
- **Not tested:** Live authenticated result selection and cross-pathway result click-through.
