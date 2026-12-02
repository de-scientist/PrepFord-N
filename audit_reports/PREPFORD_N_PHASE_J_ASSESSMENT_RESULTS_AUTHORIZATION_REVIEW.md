# PREPFORD-N — PHASE J: ASSESSMENT RESULTS AUTHORIZATION REVIEW

- **Target BFF Route:** `src/app/api/nexus/strata/assessment/result/route.ts`
- **Authorization Helper:** `src/lib/auth/learnerAuthorization.ts`
- **Hosted Backend Resource:** `/api/castoline/strata/assessment/exams/results/*`
- **Review Date (UTC):** `2026-12-02`

---

## 1. Security Control Verification Matrix

| Security Requirement | Pre-Phase-J Status | Phase J Action | Verified Post-Phase-J Status |
|---|---|---|---|
| `verifyLearnerSession(req)` executes before backend access | **PASS** | Retained | **PASS (Automated Test Verified)** |
| Learner identity derived from verified session, not client input | **PARTIAL GAP** *(client query params `userId`, `learnerId`, `userGuidId`, `email` were forwarded)* | Added `stripClientIdentityParams(outgoingParams)` | **PASS (Automated Test Verified)** |
| Ownership filtering enforced on `results[]`, `items[]`, and arrays | **PASS** *(checked `userId`; lacked `userGuidId` check)* | Added `userGuidId` ownership check in `recordBelongsToLearnerPathway()` | **PASS (Automated Test Verified)** |
| Ownership filtering enforced on `users[]` (`fetchtype=absolute` DTO) | **FAIL / GAP** *(`filterResultPayload()` only checked `results` and `items`, leaving `obj.users` unfiltered)* | Added fail-closed `obj.users` group filtering via `matchRecordOwner()` + per-group `filterRecordsByLearnerPathway()` + `totalUsers` reconciliation | **PASS (Automated Test Verified)** |
| RN / PN pathway boundaries preserved | **PASS** | Retained & verified on `absolute` + `relative` | **PASS (Automated Test Verified)** |
| Cross-learner access rejected | **PARTIAL** *(bypassable via `fetchtype=absolute` `users[]` shape)* | Closed `users[]` gap; Learner B groups stripped | **PASS (Automated Test Verified)** |
| Unauthorized requests fail closed | **PASS** | Retained | **PASS (Automated Test Verified)** |
| Backend redirects (`3xx`/`opaqueredirect`) cannot bypass auth | **PASS** (`redirect: "manual"` → `401`) | Retained & regression tested | **PASS (Automated Test Verified)** |
| Sensitive response bodies never logged | **PASS** | Retained & regression tested (`LOG-J-01`) | **PASS (Automated Test Verified)** |

---

## 2. Critical Finding Discovered During Phase J-03 Deep Inspection

Although Phase I Correction noted that `result/route.ts` already called `verifyLearnerSession(req)` and `filterResultPayload()`, deeper inspection of `src/lib/hooks/nexus/strata/assessment/results/absolute/useAbsoluteStrataAssessmentResults.tsx` revealed that `fetchtype=absolute` returns `StrataUserExamResultResponse`:

```ts
{
  users: Array<{
    userId: number;
    userGuidId?: string;
    userName?: string;
    email?: string;
    results: StrataExamResultItem[];
  }>;
  totalUsers: number;
  ...
}
```

Because `filterResultPayload()` previously checked only `Array.isArray(obj.results)` and `Array.isArray(obj.items)`, an authenticated learner calling `GET /api/nexus/strata/assessment/result?fetchtype=absolute` could receive an unfiltered `users[]` array containing other learners' `userId`, `userGuidId`, `userName`, `email`, and exam results.

**Phase J Fix Implemented:**
- `filterResultPayload()` now explicitly handles `Array.isArray(obj.users)`, keeping **only** groups where `matchRecordOwner(group, learner) === true` (failing closed if no owner match exists), filtering each matched group's `results` array through `filterRecordsByLearnerPathway()`, and updating `totalUsers` to the filtered length.
- `outgoingParams` strips `userId`, `user_id`, `userGuidId`, `user_guid_id`, `learnerId`, `learner_id`, `email`, `userName`, and `username` before forwarding.
- `recordBelongsToLearnerPathway()` now also enforces `userGuidId` equality whenever both `learner.guidId` and `record.userGuidId` are present.

---

## 3. Residual Backend Responsibility

PrepFord-N's BFF now enforces defense-in-depth across all `fetchtype` modes (`relative`, `absolute`, `current`, `distinct`, `nominal`). However, because the hosted backend returned `HTTP 200` (`>300 KB`) to unauthenticated tenant-only requests against `/api/castoline/strata/assessment/exams/results/list/absolute`, backend-side authentication, ownership, and pathway authorization remain a **mandatory Backend Owner remediation item** before production release.
