# PREPFORD-N — PHASE J: SUBSCRIPTION PACKAGE AUTHORIZATION REVIEW

- **Target BFF Route:** `src/app/api/nexus/dominion/subscription/package/route.ts`
- **Public Pricing Counterpart:** `src/app/api/nexus/dominion/subscription/item/route.ts`
- **Hosted Backend Resource:** `/api/castoline/nexus/subscription/packages/*`
- **Review Date (UTC):** `2026-12-02`

---

## 1. Resource Classification: Protected Learner Data vs Public Catalogue

| Route | Backend Resource | Data Returned | Classification | Anonymous Access |
|---|---|---|---|---|
| `src/app/api/nexus/dominion/subscription/item/route.ts` | `/api/castoline/nexus/subscription/items/*` | Public NCLEX-RN / NCLEX-PN subscription plan tiers, pricing, durations | **INTENDED PUBLIC ENDPOINT** | **Preserved** (`GET` public; NCLEX scope filtered; mutations admin-only) |
| `src/app/api/nexus/dominion/subscription/package/route.ts` | `/api/castoline/nexus/subscription/packages/*` | Learner-specific purchased packages, active/inactive entitlements (`userSubscriptions`), payment provider records (`stripeSubscriptions`, `mPesaSubscriptions`, etc.), and `systemUsers` PII (`id`, `guidId`, `userName`, `email`, `phoneNumber`, `role`) | **CONFIRMED SECURITY VULNERABILITY → REMEDIATED AT BFF** | **Prohibited** (`GET` & `POST` require verified learner session; `PUT`/`DELETE` require admin) |

**Verification of Public Pricing Experience:**
Public pages (`/`, `/nclex-rn`, `/nclex-pn`, `/pages/subscriptions`, `SubscriptionItem.tsx`, `course-finder.tsx`) consume `/api/nexus/dominion/subscription/item` — **not** `/api/nexus/dominion/subscription/package`. Hardening `subscription/package/route.ts` therefore introduces **zero breakage** to public pricing or subscription discovery. Authenticated dashboard gates (`DashboardsAccessGate.tsx`, `useExamAccessGuard.tsx`) check `!user` before entitlement state and handle `401` cleanly by treating unauthenticated callers as having no active subscription.

---

## 2. Pre-Remediation Gaps Identified (Direct Code Inspection)

1. **`GET` lacked `verifyLearnerSession(req)`:** Any unauthenticated caller could invoke `GET /api/nexus/dominion/subscription/package?fetchtype=absolute|discrete|distinct|relative`, causing the BFF to inject server-side tenant headers (`x-site-key`) and forward directly to the hosted backend.
2. **No learner ownership filtering:** Multi-user payloads (including `systemUsers[]` and cross-learner package lists on `fetchtype=absolute`) were returned unfiltered.
3. **No client identity parameter stripping:** Query parameters such as `userId`, `userGuidId`, `learnerId`, or `email` were forwarded verbatim.
4. **No `redirect: "manual"`:** Backend `3xx` restoration redirects were not intercepted fail-closed.
5. **`POST` (checkout initiation) checked header presence only:** Checked `!castoLine || !castoBadge` rather than verifying the session with `verifyLearnerSession(req)`.
6. **Verbose URL logging:** `console.log` printed the full backend URL including query parameters.

---

## 3. Phase J BFF Remediation Applied

In `src/app/api/nexus/dominion/subscription/package/route.ts`:

1. **Strict `GET` Authorization & Validation:**
   - Validates `fetchtype` (`absolute`, `distinct`, `discrete`, `relative`) first (`400` on invalid).
   - Validates optional `pathway` parameter via `validateNclexPathwayParam()` (`403` on out-of-scope tracks such as `ATI_TEAS`, `HESI_A2`, `GED`).
   - Calls `verifyLearnerSession(req)` **before** any protected backend call; fails closed (`401`/`403`) on missing, invalid, expired, or 3xx-redirected sessions.
   - Enforces pathway binding (`403` if learner's server-bound pathway conflicts with requested pathway).
2. **Identity Parameter Stripping & Redirect Safety:**
   - Calls `stripClientIdentityParams(outgoingParams)` and removes `pathway` before forwarding.
   - Enforces `redirect: "manual"` and rejects `301`/`302`/`303`/`307`/`308`/`opaqueredirect` with `401`.
3. **Server-Side Learner Ownership Filtering (`filterSubscriptionPackagePayload`):**
   - Matches `systemUsers[]` entries against verified `learner.id`, `learner.guidId`, or `learner.email` and prunes `systemUsers` to **only** the authenticated learner's own projection.
   - Rejects records with contradicting direct `userId`, `userGuidId`, or `email` fields.
   - Fails closed on `fetchtype=absolute` for any record lacking an explicit owner match (`requireExplicitOwner: true`).
   - Reconciles `skewTotal` / `totalItems` counts after filtering.
4. **`POST` Hardening:** Upgraded checkout initiation to `verifyLearnerSession(req)` while preserving valid authenticated checkout behavior. `PUT` and `DELETE` preserve `verifyCatalogueMutationAuthorization()`.
5. **Logging Hygiene:** Removed URL/query logging; zero tokens, PII, or backend payloads are logged.

---

## 4. Residual Backend Responsibility

Securing `subscription/package/route.ts` protects PrepFord-N's BFF boundary, but direct requests to `https://explicitbackend.com/api/castoline/nexus/subscription/packages/list/absolute` remain the **Hosted Backend Owner's** responsibility to secure with server-side learner authentication and ownership checks (see `PREPFORD_N_PHASE_J_HOSTED_BACKEND_OWNER_REMEDIATION_REQUEST.md`).
