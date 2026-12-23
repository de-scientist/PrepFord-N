# PHASE N.4.11 — FREE ACCESS & SUBSCRIPTION ACCEPTANCE REPORT

**Date:** 2026-12-23  
**Automated Unit & Integration Verification:** **PASS**  
**Live Authenticated B1–B4 Execution:** **BLOCKED** (missing authorized QA credentials)

## 1. Ten-Question Allowance & Storage Isolation (`N411-C`)
- **Storage Key Format:** `prepford_free_access_v1:{pathway}:{learnerKey}` preserved in `src/lib/learner/freeAccessEntitlement.ts`.
- **Learner Key Resolution:** Verified `guidId` → `id_{id}` → `email_{email}` → `guest` fallback chain.
- **Idempotency:** `recordFreeAccessQuestionAttempt` consumes an attempt only on actual saved submissions and ignores duplicate keys, mount, refresh, and pagination.
- **Pathway Isolation:** RN and PN allowances are stored under separate keys and do not leak across pathways.
- **Corrupt Storage Recovery:** Invalid JSON in `localStorage` recovers safely to empty state without crashing.
- **Honest Security Boundary:** Client `localStorage` allowance remains a frontend UX control, not server-enforced security.

## 2. Subscribed Account Bypass (`useExamAccessGuard.tsx`, `freeAccessEntitlement.ts`)
- `capFreeAccessQuestions` and `evaluateFreeAccessExamState` return full question pools (`full_access`) for subscribed learners without applying the 10-question cap.
- `useExamAccessGuard` defers subscription queries until `!loading && Boolean(user)` so no premature subscription requests fire while authentication state is unresolved.
