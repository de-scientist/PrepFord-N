# PREPFORD-N — PHASE N.4.1 BASELINE AND RECONCILIATION REPORT

**Date:** 2026-12-21  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`  
**Branch:** `main`  
**HEAD:** `e84b5c4a96eb76eb7e16f0474c197a24eac414ee` (`docs(release): update Phase N.3 final report with deployment results`)  
**Origin:** `https://github.com/de-scientist/PrepFord-N.git` (`refs/heads/main` -> `e84b5c4a96eb76eb7e16f0474c197a24eac414ee`)  
**Upstream:** `https://github.com/rhenisstate-stack/PrepFord.git` (`refs/heads/main` -> `e84b5c4a96eb76eb7e16f0474c197a24eac414ee`)  
**Divergence:** None (`HEAD`, `origin/main`, and `upstream/main` match at `e84b5c4`).

---

## 1. Phase N.4 Working-Tree Reconciliation

- **Uncommitted Phase N.4 Baseline:** 26 modified tracked files, 1 new test file (`tests/phase-n4-verification.test.ts`), 10 Phase N.4 reports (`PREPFORD_N_PHASE_N4_*.md`), and 1 protected master report (`PREPFORD_N_MASTER_IMPLEMENTATION_COMMIT_AND_BROWSER_VERIFICATION_REPORT.md`).
- **Staged Changes:** None (`0` staged files).
- **Protected Files:** `.env.local`, all `.env*` files, and `PREPFORD_N_MASTER_IMPLEMENTATION_COMMIT_AND_BROWSER_VERIFICATION_REPORT.md` were preserved untouched.

---

## 2. Phase N.4 Code vs. Backend Contract Findings

1. **`backendAssessments.ts` & `liveBackendProvider.ts` Pagination Mismatch (`N41-DEF-01`):**
   - Phase N.4 sent `page` / `perPage` and read `totalPages`.
   - Live backend inspection proved the .NET Castoline API expects `dynamicPage` / `dynamicPerPage` (matching `strataService.ts`) and returns `skewTotalPages` / `skewTotal`. Consequently, Phase N.4 truncated RN exams at 20/74 and PN exams at 20/388.
2. **Transient 5xx Handling (`N41-DEF-02`):**
   - Live backend `subjects/list/distinct` and `exams/list/distinct` occasionally returned transient HTTP 500 under initial/concurrent calls. Added bounded 1-retry for GETs while preserving fail-closed behavior.
3. **BFF Distinct Filter Fail-Open (`N41-DEF-03`):**
   - `exam/route.ts` and `subject/route.ts` `fetchtype=distinct` filters returned `true` when `assessmentGuidId`/`courseGuidId` was absent; `course/route.ts` filtered against `ALLOWED_PROGRAM_GUIDS` instead of the requested pathway GUID. All three were tightened to fail closed.
4. **`listCourses` Missing Pagination (`N41-DEF-04`):**
   - `LiveBackendProvider.listCourses` only fetched page 1; updated to paginate `dynamicPage`/`skewTotalPages`.
5. **Dark-Mode Footer Contrast (`N41-DEF-05`):**
   - `PanelThemeContext.tsx` defaulted `footer` (and panel surfaces) to `"light"`, so switching `global` to `"dark"` turned `--text-color` white while `--footer-bg` stayed `#FFFFFF`. Fixed by defaulting panel surfaces to `"system"` and syncing non-custom surfaces on `setTheme("global", ...)`.
