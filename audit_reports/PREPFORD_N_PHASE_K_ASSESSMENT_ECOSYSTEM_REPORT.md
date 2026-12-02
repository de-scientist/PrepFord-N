# PREPFORD-N — PHASE K
# Assessment Ecosystem Report (CAT, RAT, StandAlone & Exam Runner)

**Date:** 2026-12-02  
**Status Summary:** **Implemented (with clearly labeled Development Simulation Engine)**

---

## 1. Distinct Assessment Modes Established

PrepFord-N now exposes three distinct, non-collapsed assessment experiences on both **NCLEX-RN** and **NCLEX-PN** pathways:

### 1.1 CAT — Computer Adaptive Testing
- **Routes:** `/dashboards/nclex-rn/vista/assessment/cat`, `/dashboards/nclex-pn/vista/assessment/cat`
- **Component:** `src/components/assessments/CatWorkspace.tsx`
- **Capabilities:** CAT introduction, methodology & simulation notice, delivery mode selector (`Tutor` / `Assessment`), item count config, Client Need domain filter, forward-only adaptive item sequencing (stepping `Easy -> Moderate -> Hard` via `selectNextSimulatedCatQuestion`), calm timer, flagging, scratchpad, post-exam results & full rationale review, and CAT history.
- **Transparency:** Explicitly labeled *"Simulated CAT Engine (Development Mode) — NOT a live psychometric IRT engine"*.

### 1.2 RAT — Readiness Assessment Test
- **Routes:** `/dashboards/nclex-rn/vista/assessment/rat`, `/dashboards/nclex-pn/vista/assessment/rat`
- **Component:** `src/components/assessments/RatWorkspace.tsx`
- **Capabilities:** Instructions, PREform's exact 4-tier non-overlapping readiness criteria (`Very High >=75%`, `High 65–74%`, `Borderline 55–64%`, `Low <55%`), strictly timed Assessment Mode execution, 4-tier readiness report, Client Needs breakdown, full rationale review, retake, and RAT history.

### 1.3 StandAlone Assessment Mode
- **Routes:** `/dashboards/nclex-rn/vista/assessment/standalone`, `/dashboards/nclex-pn/vista/assessment/standalone`
- **Component:** `src/components/assessments/StandAloneWorkspace.tsx`
- **Capabilities:** Filterable by Subject and/or Client Need (supports `?clientNeed=` deep-linking from Dashboard & Client Needs pages), Tutor Mode (instant "Check Answer & View Rationale") vs. Assessment Mode, free bidirectional item navigation via the Question Navigator palette, flagging, scratchpad, and retake.

## 2. Reusable Exam Runner & Question Interactions
- **Component:** `src/components/assessments/FrontendExamRunner.tsx`
- **Question Formats:** Single-Choice, Select All That Apply (SATA) with **exact selection-count validation** (`validateSataSelectionCount`), and Clinical Scenarios with structured **Clinical Exhibits** (labs/vitals with `critical`/`low`/`high` indicators).
- **Preservation:** All existing `/web/(livexams)` 19-type NGN question components and `examContract.ts` rules remain untouched and verified.
