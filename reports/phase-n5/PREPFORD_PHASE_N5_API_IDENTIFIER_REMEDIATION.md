# PREPFORD PHASE N.5 — API IDENTIFIER REMEDIATION REPORT

## 1. Production Defect

Calling `/api/nexus/strata/assessment/exam?fetchtype=nominal&identifier=cc392621-7597-4ad0-a468-5040f370449a&dynamicPage=1&dynamicPerPage=96&dynamicSearch=&dynamicSortDirection=asc&dynamicLearningStrataName=subject` returned:

- **HTTP 400**: `"Unsupported or unauthorized programme identifier. Only NCLEX-RN and NCLEX-PN are supported."`

## 2. Root Cause

In `src/app/api/nexus/strata/assessment/exam/route.ts` (`fetchtype === "nominal"`), `requestedPathway` fell back to `url.searchParams.get("pathway") ?? rawIdentifier`. When `useNominalStrataExams` queried exams for a **subject** (`dynamicLearningStrataName=subject`), `rawIdentifier` was a subject UUID rather than a programme GUID, and `pathway` was not passed—causing `isAllowedNclexIdentifier(rawIdentifier)` to reject the valid subject UUID.

## 3. Remediation

1. **BFF Route (`src/app/api/nexus/strata/assessment/exam/route.ts`)**:
   - Separated `pathwayParam` (`url.searchParams.get("pathway")`) from child strata identifiers (`dynamicLearningStrataName` in `course`, `subject`, `unit`, `lesson`, `topic`, `concept`, `fact`).
   - Preserved strict `isAllowedNclexIdentifier` validation on `pathwayParam` and top-level `program` lookups.
   - Resolved `resolvedPathway` from `pathwayParam` or authenticated learner session without rejecting valid child strata UUIDs.
2. **Client Hook (`src/lib/hooks/nexus/strata/assessment/learning/exams/nominal/useNominalStrataExams.tsx`)**:
   - Inferred `pathway` from explicit prop, `resolveNclexPathway(parentIdentifier, "assessment")`, or current pathname (`/nclex-pn` vs `/nclex-rn`) and forwarded `pathway` cleanly.
   - Added `loading`, `error`, and `retry` state and replaced noisy console errors with `devLog`.

## 4. Verification Status

- **Automated Verified**: `N5-API-01` and `N5-API-02` in `tests/phase-n5-evolution.test.ts` (confirming subject UUID returns 200 and invalid `pathway=HESI_A2` returns 400).
- **Backend-Contract Verified**: `ExplicitBackend` was not modified.
