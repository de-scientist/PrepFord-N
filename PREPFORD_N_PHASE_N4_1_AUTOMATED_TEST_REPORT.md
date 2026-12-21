# PREPFORD-N — PHASE N.4.1 AUTOMATED TEST REPORT

**Date:** 2026-12-21  
**Command Runner:** Windows PowerShell 5.1 (`C:\Users\gitau\Documents\PrepFord-N`)

---

## 1. Automated Verification Results (After Final Edit)

| Check | Command | Result | Exit Code |
|---|---|---|---|
| Unit & Integration Tests | `npm test` (`npx tsx --import ./tests/register-server-only.mjs --test tests/*.test.ts`) | **222 / 222 PASS** (`0` fail, `0` skipped) | `0` |
| TypeScript Check | `npx tsc --noEmit` | **PASS** (`0` errors) | `0` |
| ESLint | `npm run lint` | **PASS** (`0` warnings/errors) | `0` |
| Git Diff Hygiene | `git diff --check` | **PASS** | `0` |
| Production Build | `npm run build` | **PASS** (`488` static pages generated) | `0` |

---

## 2. Evidence Classification

- **Mocked / Unit / Static Tests (`216` tests):** Covers `tests/phase-n4-verification.test.ts` (updated mock regex for `dynamicPage=`) and `tests/phase-n4-1-verification.test.ts` (`dynamicPage`/`dynamicPerPage`, `skewTotalPages`, deduplication, 5xx retry, `listCourses` pagination, fail-closed `distinct` BFF filters, auth `401` boundaries, Exam Mode answer-key stripping, upsert scoring integrity, `BackendAssessmentCatalog` search/filter, and `PanelThemeContext` footer sync).
- **Live Backend Probes (Non-mocked):** Verified against `http://localhost:3000` BFF -> live backend (`4/4` RN subjects, `74/74` RN exams, `3/3` PN subjects, `388/388` PN exams, `400`/`401` boundary responses).
- **Authenticated Production Acceptance Tests:** **Not executed** (authorized RN/PN learner accounts unavailable).
