# PREPFORD-N — PHASE J: FINAL DECISION

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Decision Date (UTC):** `2026-12-02`
- **Canonical Hosted Backend:** `https://explicitbackend.com`
- **Phase J Verdict:** **BLOCKED**
- **Production Release Authorization:** **NOT AUTHORIZED — MANDATORY EXTERNAL & SECURITY GATES REMAIN OPEN**

---

## 1. Core Determination

### 1.1 Subscription Packages vs Public Pricing
- **`/api/castoline/nexus/subscription/packages/list/absolute`** (and BFF `src/app/api/nexus/dominion/subscription/package/route.ts`) is **PROTECTED LEARNER DATA**, **NOT** public pricing. It returns learner-specific purchased packages, active/inactive entitlements (`userSubscriptions`), payment provider transaction/customer records (`stripeSubscriptions`, `mPesaSubscriptions`, etc.), and embedded user PII (`systemUsers` with `email`, `phoneNumber`, `userName`).
- Public subscription pricing and plan discovery is served separately by **`/api/castoline/nexus/subscription/items`** (`src/app/api/nexus/dominion/subscription/item/route.ts`), which remains **INTENDED PUBLIC ENDPOINT** and was preserved without disruption.
- Because the hosted backend returned `HTTP 200` with learner subscription package records to an unauthenticated tenant-only request, this is a **CONFIRMED SECURITY VULNERABILITY** at the hosted backend (and was a confirmed BFF vulnerability prior to Phase J).

### 1.2 Assessment Results Exposure
- **`/api/castoline/strata/assessment/exams/results/list/absolute`** returns per-user assessment results (`users[]` containing `userId`, `userGuidId`, `userName`, `email`, scores, and answers). Its unauthenticated `HTTP 200` (`>300 KB`) response with tenant headers alone is a **CONFIRMED SECURITY VULNERABILITY** at the hosted backend.
- At the local BFF (`src/app/api/nexus/strata/assessment/result/route.ts`), `verifyLearnerSession(req)` already blocked anonymous callers, but Phase J deep inspection uncovered an **AUTHORIZATION DESIGN GAP** where `filterResultPayload()` did not filter the `users[]` envelope returned by `fetchtype=absolute` and forwarded client-supplied identity query parameters. Both BFF gaps are now closed.

### 1.3 Local BFF Protections Implemented & Verified in Phase J
1. `src/lib/auth/learnerAuthorization.ts`: Added `stripClientIdentityParams()`, `matchRecordOwner()`, and `userGuidId` ownership validation.
2. `src/app/api/nexus/dominion/subscription/package/route.ts`: Enforced `verifyLearnerSession(req)` on `GET` and `POST`, pathway validation/binding, client identity param stripping, `redirect: "manual"` (`3xx` → `401`), fail-closed learner ownership filtering (`filterSubscriptionPackagePayload` + `systemUsers` pruning), and removed URL logging.
3. `src/app/api/nexus/strata/assessment/result/route.ts`: Closed the `fetchtype=absolute` `users[]` cross-learner filtering gap and stripped client identity override parameters.
4. `src/app/api/nexus/strata/assessment/exam/route.ts`: Enforced `verifyLearnerSession(req)` on `fetchtype=live` and `fetchtype=diy` + `redirect: "manual"`, preserving public catalogue discovery (`distinct`, `absolute`, `relative`, `nominal`).
5. `src/app/api/users/user/route.ts`: Enforced `verifyLearnerSession(req)` on `GET ?fetchtype=current`, admin authorization on `GET ?fetchtype=absolute|distinct|relative` and `POST`/`PUT`/`DELETE`, and `redirect: "manual"`.
6. **Verification (`G-09` Local):** `10/10` new Phase J security tests, `74/74` total `npm test`, `npx tsc --noEmit` (`0` errors), `npm run lint` (`0` warnings/errors), `git diff --check` (clean), and `npm run build` (`436/436` pages, exit `0`).

---

## 2. Why the Final Verdict Remains **BLOCKED**

**Core principle: Secure both sides of the boundary.** PrepFord-N's BFF boundary is now hardened and locally verified, but production release remains **BLOCKED** by mandatory external-owner dependencies:

1. **Hosted Backend Owner (`G-07`, `G-08`):** Must remediate unauthenticated tenant-only reads on `/api/castoline/strata/assessment/exams/results/list/absolute` and `/api/castoline/nexus/subscription/packages/list/absolute`, enforce backend learner ownership/pathway checks, and supply non-production verification evidence (`PREPFORD_N_PHASE_J_HOSTED_BACKEND_OWNER_REMEDIATION_REQUEST.md`).
2. **Infrastructure & Deployment Owner (`G-01`, `G-08`):** Must confirm plaintext port `8008` is restricted/disabled, apply production `SKEW_LINE_DOTNET_BASE_URL=https://explicitbackend.com`, and review Caddy HSTS configuration (`PREPFORD_N_PHASE_J_PRODUCTION_HTTPS_CONFIGURATION_HANDOFF.md`).
3. **Security Lead + Infrastructure Owner (`G-02`, `G-08`, `G-12`):** Must close the external historical log incident (`G-02`), record formal risk disposition for non-`HttpOnly` session cookies (`G-08`), and issue signed `G-12` approval.
4. **QA / Product Owner + Backend Owner (`G-03`–`G-07`):** Must supply approved non-production RN, PN, subscribed, unsubscribed, and Learner A/B accounts to execute live HTTPS acceptance and isolation verification.
5. **Release Manager / Repository Owner (`G-13`):** Must issue formal release governance authorization after all mandatory blockers close.

---

## 3. Can Further Work Safely Continue Within PrepFord-N?

- **Release advancement is BLOCKED by external owners** (Hosted Backend Owner, Infrastructure/Deployment Owner, Security Lead, QA/Product Owner, and Release Manager).
- **Optional non-blocking local hardening within PrepFord-N** (such as adding BFF auth gates to `/api/seek?fetchtype=history` or non-learner admin read routes `/api/system/role`, `/api/system/privilege`, `/api/system/license`, `/api/users/controls/session`) can safely continue if requested, but will **not** unblock production release until the external gates above are closed.
