# PREPFORD-N — PHASE K.1
# Assessment Workflow Validation Report

**Date:** 2026-12-02
**Scope:** CAT, RAT, StandAlone, and `FrontendExamRunner` (Tutor Mode & Assessment Mode)

---

## 1. CAT (Computer Adaptive Testing)

- **Routes:** `/dashboards/nclex-rn/vista/assessment/cat`, `/dashboards/nclex-pn/vista/assessment/cat`
- **Component:** `src/components/assessments/CatWorkspace.tsx` + `FrontendExamRunner.tsx`
- **Verified Behaviors:**
  - Distinct configuration & launch screen with explicit simulated-CAT disclosure (no fabricated IRT ability estimates or confidence intervals).
  - Forward-only item delivery using `selectNextSimulatedCatQuestion` (exported via `src/lib/frontend-data/service.ts`): advances difficulty (`moderate -> hard`) on correct answer and steps down (`moderate -> easy`) on incorrect answer.
  - Timer, flagging, scratchpad, submission, difficulty progression summary, Client Needs breakdown, and full item-by-item rationale review.

---

## 2. RAT (Readiness Assessment Test)

- **Routes:** `/dashboards/nclex-rn/vista/assessment/rat`, `/dashboards/nclex-pn/vista/assessment/rat`
- **Component:** `src/components/assessments/RatWorkspace.tsx` + `FrontendExamRunner.tsx`
- **Exact PREform 4-Tier Threshold Validation (`computeReadinessTier`):**

| Test Score | Expected Tier | Observed Tier | Result |
|---|---|---|---|
| `0%`, `54%`, `54.9%` | `Low` | `Low` | **PASS** |
| `55%`, `55.1%`, `64%`, `64.9%` | `Borderline` | `Borderline` | **PASS** |
| `65%`, `65.1%`, `74%`, `74.9%` | `High` | `High` | **PASS** |
| `75%`, `75.1%`, `100%` | `Very High` | `Very High` | **PASS** |

- Timed Assessment Mode enforced; correctness and rationales remain hidden until submission.

---

## 3. StandAlone Assessment Mode

- **Routes:** `/dashboards/nclex-rn/vista/assessment/standalone`, `/dashboards/nclex-pn/vista/assessment/standalone`
- **Component:** `src/components/assessments/StandAloneWorkspace.tsx` + `FrontendExamRunner.tsx`
- **Verified Behaviors:**
  - Independent mode (not merged with CAT or RAT).
  - Supports Subject & Client Need filtering (including deep-link query params from Client Needs workspace).
  - Supports explicit Tutor Mode vs Assessment Mode selection, bidirectional question navigation, and full attempt recording.

---

## 4. Exam Runner Integrity (`FrontendExamRunner.tsx`)

- **Assessment Mode:** `showTutorState = deliveryMode === "tutor" && isChecked` guarantees zero correctness highlighting or rationale disclosure before submission.
- **Tutor Mode:** On-demand `Check Answer & View Rationale` reveals correctness, clinical rationale, and clinical takeaway.
- **SATA Exact Selection-Count Validation:** `toggleOption` enforces upper bound immediately and `validateCurrentSata` (`validateSataSelectionCount`) enforces exact selection count before checking or advancing.
- **Clinical Scenarios & Exhibits:** Structured EHR-style scenario cards and lab/vitals exhibit tables with abnormal/critical value highlighting.
- **Timers, Flags & Scratchpad:** Live elapsed timer with show/hide toggle, per-question flag toggle, and expandable scratchpad persisted into the submitted attempt record.
