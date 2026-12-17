# PREPFORD-N — LOGIN AND PATHWAY SELECTION REPORT

**Date:** 2026-12-17  
**Phase:** Phase Two — Login and Pathway Selection Redesign  

---

## 1. Objective & Previous Behavior

- Previously, `src/app/(web)/auth/login/page.tsx` defaulted `DEFAULT_LANDING_PATH` to `/pages/entrance` (which redirected to `/#nursing-pathways`), requiring learners to select their pathway *after* signing in.
- `dashboardName` was hardcoded to `"web"` on login submission.

---

## 2. Implemented Changes

1. **Pathway Selection UI (`src/app/(web)/auth/login/page.tsx`):**
   - Added an accessible `role="radiogroup"` selector for **NCLEX-RN** (Registered Nurse • 6-Step CJMM) and **NCLEX-PN** (Practical Nurse • 4-Step Care) with distinct PrepFord visual styling (`#0A6265` / `#F1F6F4` for RN and `#C58B43` / `#F5EDE2` for PN).
   - Supports URL pre-selection via `?pathway=nclex-rn|nclex-pn` or `?next=/dashboards/nclex-pn...`.
   - Preserves the selected pathway through form submission (`dashboardName: "nclex-rn" | "nclex-pn"`) and Google social sign-in `redirectPath`.
   - Preserves password recovery (`/auth/recovery/password`), registration (`/auth/register`), and explicit safe `?next=` redirects.

2. **Post-Login Entitlement & Identity Validation (`src/lib/auth/authValidation.ts`):**
   - Added `resolvePostLoginDestination()` to verify the `/api/auth/session` response after authentication.
   - Fails closed if the session cannot be verified (`logged_in !== true` and no user payload).
   - Blocks unauthorized pathway selection if the backend user record declares a conflicting `pathway` / `programId` / `entitledPathways` array.
   - Routes authorized learners directly to `/dashboards/nclex-rn` or `/dashboards/nclex-pn` (or their explicit safe `?next=` path), eliminating the redundant post-login `/pages/entrance` step.

---

## 3. Verification

- Added unit and structural regression tests in `tests/login-pathway-selection.test.ts`.
