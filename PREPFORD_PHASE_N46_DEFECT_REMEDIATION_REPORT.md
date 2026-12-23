# PREPFORD — PHASE N.4.6 DEFECT REMEDIATION REPORT

**Date:** 2026-12-22
**Branch:** `feature/phase-n43-free-access-entitlements`

## Remediated Frontend Defects

| Defect ID | Description | Status Classification | Evidence |
|---|---|---|---|
| **N452-DEF-01** | Five-question exam submission & premature exhaustion | **Implemented, Unit-test verified**; **Authenticated / Live re-test BLOCKED** (no authorized accounts) | All 16 RN/PN exam `page.tsx` files gate `accessLocked` on `(restrictedFlat.length < rawFlat.length \|\| freeAccessState.status === "free_access_exhausted")`. In Phase N.4.6, `evaluateFreeAccessExamState` (`src/lib/learner/freeAccessEntitlement.ts`) and `usePathwayFreeAccessExam.ts` were further fixed so answering the final question of an active exam (`alreadyAnsweredInExamCount > 0`) does not prematurely trigger `free_access_exhausted` before clicking Submit. Covered by `N452-FREE-01` & `N46-FREE-01`. |
| **N452-DEF-04** | Timer lifecycle & `react-hooks/exhaustive-deps` | **Implemented, Unit-test verified, Lint verified**; **Authenticated / Live re-test BLOCKED** | All 16 `UpperStickyNavBar.tsx` implementations persist remaining seconds in `sessionStorage` (`exam_timer_remaining_${guidId}_${attemptCount}`), cap against `backendResidualSeconds` (`Math.min(...)`), and suppress countdown in Review Mode (`if (examMode === "review") return;`). In Phase N.4.6, hoisted `timerStorageKey` and added `examMode, timerStorageKey` to the countdown `useEffect` deps, resolving all 16 ESLint `react-hooks/exhaustive-deps` warnings (`N46-TIMER-01`). |
| **N452-DEF-06** | Review Mode explanations with empty `correctAnswers` | **Implemented, Unit-test verified**; **Authenticated / Live re-test BLOCKED** | `QuestionToolbar.tsx` renders rationales/depictions when `correctAnswers.length > 0 \|\| q.questionCorrectAnswers?.some((ca) => Boolean(ca.description) \|\| (ca.explanationImage && ca.explanationImage !== "NULL"))`. Covered by `N452-MODE-02` & `N46-MODE-01`. |
| **N452-DEF-08** | Free Access pagination invariance & reload recovery | **Implemented, Unit-test verified**; **Authenticated / Live re-test BLOCKED** | `capFreeAccessQuestions` preserves `alreadyAnsweredInExamCount`. In Phase N.4.6, `usePathwayFreeAccessExam.ts` also restores `answeredInExamCount` from `clientAllowance.recordedQuestionKeys` for the active `examGuidId` on reload (`N46-FREE-03`). |
| **N452-DEF-12 / 13** | Global search cross-pathway leakage & routing | **Implemented, Unit-test verified**; **Authenticated / Live re-test BLOCKED** | `filterSeekItemsForActiveScope` & `buildSeekHref` in `seekBrandConfig.ts` + `SeekModal.tsx` (`N452-SEEK-01`, `N46-SEEK-01`). |

## Backend-Owned Defects (Not Remediable in Frontend)
- **N452-DEF-11** (`freeAllowance` server-side enforcement), **N452-DEF-07 / 09 / 10 / 14 / 15** (upstream `500`s on `auth/logout`, `dominion/subscription/item`, `dominion/subscription/package`, `seek?fetchtype=history`, RN `support/message`): **Blocked** on `.NET Castoline` (`https://explicitbackend.com`).
