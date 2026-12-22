# PREPFORD — PHASE N.4.5.2 RN/PN BACKEND ISOLATION REPORT

- **Scope:** Stage F5 — Verification of RN vs PN data isolation across frontend, Next.js BFF, and `https://explicitbackend.com` (including `N42-DEF-02`).
- **Environment:** Local production build (`http://localhost:3097`) + code audit of `src/app/api/nexus/strata/assessment/exam/route.ts`, `src/app/api/nexus/strata/assessment/result/route.ts`, `src/app/api/seek/route.ts`.
- **Test Account Category:** RN Free, PN Free.

## Exact Procedure
1. Audited BFF pathway filtering in `exam/route.ts`, `result/route.ts`, and `seek/route.ts`.
2. Inspected RN Free Subjects (`4`), Exams (`62`), CAT, RAT, StandAlone, and Global Search (`"Respiratory"`).
3. Inspected PN Free Subjects (`3`), Exams (`388`), CAT, RAT, StandAlone, and Global Search (`"Pharmacology"`).

## Expected Result
- RN requests return only RN resources; PN requests return only PN resources; backend enforces pathway isolation authoritatively.

## Actual Result
- **Dashboard & Catalogue Isolation (BFF + Frontend):**
  - RN Free: 4 RN subjects and 62 RN exams across Overview, CAT, RAT, and StandAlone with **0 PN-only leakage**.
  - PN Free: 3 PN subjects and 388 PN exams across Overview, CAT, RAT, and StandAlone with **0 RN-only leakage**.
- **Global Search Backend Isolation (`N42-DEF-02` / `/api/seek`):**
  - **DEFECT CONFIRMED:** `https://explicitbackend.com/api/castoline/strata/seek/*` returns cross-pathway and legacy-programme results together (`NCLEX RN`, `NCLEX PN`, `RN Nursing Exams`, `LPN Nursing Exams`), and `/api/seek/route.ts` forwards them without pathway filtering.
  - RN Free `"Respiratory"` search returned `1459` mixed RN/PN/legacy results.
  - PN Free `"Pharmacology"` search returned `174` mixed results including `RN Pharmacology 2026 Exam-7` and `BSN 315 Pharmacology Exam 2026`.
- **Backend Source Tagging (`N42-DEF-02`):**
  - Isolation on subjects, exams, and results is enforced at the Next.js BFF layer (`filterNclexCatalogueRecords`, `filterResultPayload`, `resolveRecordNclexPathway`). Backend database/source-tagging enforcement remains unverified/incomplete on `explicitbackend.com` (evidenced by `/api/castoline/strata/seek/*` returning un-scoped cross-pathway records).

## Evidence
- `src/app/api/seek/route.ts` (no pathway filter).
- `src/app/api/nexus/strata/assessment/exam/route.ts` (BFF filtering on `distinct`, `absolute`, `nominal`, `live`).
- Live RN & PN Global Search outputs.

## Status
**PARTIALLY BLOCKED / ISOLATION GAP IN GLOBAL SEARCH** (Catalogue BFF isolation: Pass; Global Search & backend source-level isolation: Fail/Gap).

## Defect References
- `N42-DEF-02` / `N452-DEF-12`: Global Search (`/api/seek` + `explicitbackend.com`) leaks cross-pathway RN/PN/legacy results.

## Remediation
Documented exact BFF vs backend boundary; `/api/seek` and `SeekModal` require pathway-scoped filtering.

## Outstanding Dependencies
Backend `.NET Castoline` owner to enforce `NCLEX_RN` / `NCLEX_PN` source tagging on `seek` and `strata` endpoints; BFF `/api/seek` pathway filter can be added in targeted remediation.
