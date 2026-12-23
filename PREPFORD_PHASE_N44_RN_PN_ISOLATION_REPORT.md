# PREPFORD-N — PHASE N.4.4 RN/PN ISOLATION REPORT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements`

---

## 1. Pathway Isolation Hardening

1. **Centralized Filter & Pagination Reconciliation (`src/lib/config/nclexProgramIdentity.ts`):**
   - Added `filterNclexCatalogueRecords` and `reconcileFilteredPagination` using authoritative pathway identifiers (`NCLEX_RN`: ID `8`, GUID `712cb755-999e-4e87-a6a9-b1cdcf67cda2`, Assessment ID `7`; `NCLEX_PN`: ID `7`, GUID `f003919e-7865-4219-9948-559bc1b82d53`, Assessment ID `6`).
   - Excludes opposite-pathway labels (`\bNCLEX[\s_-]*PN\b` in RN, `\bNCLEX[\s_-]*RN\b` in PN) and rejects ambiguous/unclassifiable records rather than silently admitting them.
2. **BFF Nominal Exam Route (`src/app/api/nexus/strata/assessment/exam/route.ts`):**
   - Hardened `fetchtype === "nominal"` (previously unfiltered) to validate `pathway`/`identifier`, apply `filterNclexCatalogueRecords`, and reconcile `skewTotal` / `skewTotalPages`.
3. **Frontend Hooks:**
   - Added defensive filtering and pagination reconciliation in `useNominalStrataExams.tsx`, `useAbsoluteStrataExams.tsx`, and `useAbsoluteStrataSubjects.tsx`.
4. **Free Access Counter Isolation:**
   - RN (`NCLEX_RN`) and PN (`NCLEX_PN`) allowances are stored under separate keys (`prepford_free_access_v1:NCLEX_RN:...` vs `prepford_free_access_v1:NCLEX_PN:...`).

## 2. Backend Source-Tagging Dependency

- Frontend/BFF filtering cannot repair mis-tagged records in the `.NET Castoline` database if a record carries an RN `assessmentGuidId` AND lacks any PN label. Backend database source tagging remains a separate backend-owner dependency.

## 3. Verification Status

- **Implemented:** Yes.
- **Automated-test verified:** Yes (`N44-ISO-01`, `N43-DEF-02`).
- **Backend-contract verified:** Yes (mocked BFF route contract tests).
- **Production verified:** **Not applicable** (no deployment in this phase).
