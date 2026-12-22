# PREPFORD-N — PHASE N.4.4 QUIZNURSE PARITY AUDIT

**Date:** 2026-12-22  
**Branch:** `feature/phase-n43-free-access-entitlements`

---

## 1. Parity Findings

| Dimension | QuizNurse Reference Model | PrepFord-N Phase N.4.4 Implementation | Status |
|---|---|---|---|
| Unauthenticated vs authenticated | Guests see curated/public preview or login prompt; authenticated learners get pathway-scoped access | `useExamAccessGuard` preserves login & email verification; `generic` and all 7 sibling layouts preserve `guestLocked` curated `targetQuestions` | **Implemented / Automated-test verified** |
| Subscription detection | Backend-confirmed active & paid subscription grants full access | `useDiscreteDominionSubscriptionPackages` exposes `loading` & `error`; `useExamAccessGuard` & exam layouts check `Active`, `Paid`/`Yes`, `validFrom`/`validUntil`, and user scoping | **Implemented** |
| Full subject & exam catalogue visibility | Unsubscribed learners browse all subjects and exams in their pathway | No subscription filter hides subjects or exams in `distinct/overview`, `absolute/overview`, `absolute/outline`, or `BackendAssessmentCatalog` | **Implemented** |
| Free question allowance | 10-question allowance for unsubscribed learners | `FREE_ACCESS_QUESTION_LIMIT = 10` in `freeAccessEntitlement.ts`; persistent pathway+learner-scoped counter in `localStorage` reconciled with backend `freeAllowance` when present | **Implemented / Automated-test verified** |
| Question-count restrictions | Cap accessible questions to remaining allowance | `capFreeAccessQuestions` + `usePathwayFreeAccessExam` integrated across all 16 RN & PN exam layouts (`generic`, `atlas`, `cascade`, `classic`, `glacial`, `orbit`, `pulse`, `zen`) | **Implemented / Automated-test verified** |
| Upgrade prompts & subscription nav | Clear upgrade prompt routing to pathway subscription plans | `FreeAccessBanner`, `FreeAccessExhaustedCard`, and `useExamAccessGuard` route to `/dashboards/{nclex-rn\|nclex-pn}/vista/subscriptions/items` | **Implemented / Automated-test verified** |
| Assessment launch restrictions | Free learners can launch exams while allowance > 0; blocked once exhausted | `useExamAccessGuard` permits launch when `freeAllowance.remaining > 0` and shows upgrade modal when exhausted | **Implemented** |
| Exhaustion & refresh safety | Counter does not reset on refresh, subject switch, exam switch, or mode switch | `prepford_free_access_v1:{pathway}:{learnerKey}` persists `recordedQuestionKeys` per pathway+learner; idempotent on saved submission events only | **Implemented / Automated-test verified** |

## 2. Explicit Security & Backend Limitations

- QuizNurse standalone source code is external to `PrepFord-N`.
- PrepFord `.NET Castoline` backend source is unavailable; server-side cross-device atomic allowance enforcement remains **Blocked** on backend-owner implementation.
- Client-side `localStorage` persistence is a frontend UX boundary and is not tamper-proof or cross-device authoritative.
