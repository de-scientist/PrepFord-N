# PREPFORD-N — PHASE J: READ-ENDPOINT SECURITY ASSESSMENT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Canonical Hosted Backend:** `https://explicitbackend.com`
- **Assessment Date (UTC):** `2026-12-02`
- **Scope & Boundaries:** Zero remote backend modifications, zero broad remote probes, zero learner PII retrieved or stored, zero `.env.local` modifications. Findings are grounded in Phase I Correction direct observations and complete local application contract/DTO inspection.

---

## 1. Executive Summary & Classifications

| # | Hosted Backend Endpoint | Resource Nature | Hosted Backend Finding Classification | Local BFF Finding Classification |
|---|---|---|---|---|
| 1 | `GET /api/castoline/nexus/subscription/packages/list/absolute?fetchtype=absolute` | Learner-specific subscription entitlements, payment provider records, and embedded user PII (`systemUsers`) | **CONFIRMED SECURITY VULNERABILITY** *(Hosted Backend — Owner Remediation Required)* | **CONFIRMED SECURITY VULNERABILITY → REMEDIATED IN PHASE J** (`src/app/api/nexus/dominion/subscription/package/route.ts`) |
| 2 | `GET /api/castoline/strata/assessment/exams/results/list/absolute?fetchtype=absolute` | Learner-specific assessment results grouped by user (`users[]` with `userId`, `userGuidId`, `userName`, `email`, scores, answers) | **CONFIRMED SECURITY VULNERABILITY** *(Hosted Backend — Owner Remediation Required)* | **AUTHORIZATION DESIGN GAP (PARTIAL) → REMEDIATED IN PHASE J** (`src/app/api/nexus/strata/assessment/result/route.ts` enforced session auth, but `filterResultPayload()` omitted the `users[]` envelope on `fetchtype=absolute` and forwarded client identity params) |

**Critical Distinction Confirmed:**
Public subscription pricing and plan discovery in PrepFord-N is served by **`GET /api/castoline/nexus/subscription/items`** (via `src/app/api/nexus/dominion/subscription/item/route.ts`), which is an **INTENDED PUBLIC ENDPOINT**. By contrast, **`/api/castoline/nexus/subscription/packages`** is **NOT** public pricing catalogue data; it contains learner-specific purchased packages, active/inactive entitlements, payment provider identifiers, and user PII.

---

## 2. Detailed Endpoint Analysis

### 2.1 Endpoint 1: `/api/castoline/nexus/subscription/packages/list/absolute?fetchtype=absolute`

1. **What information it returns (Existing Repository Evidence — DTO Contract):**
   - Per `DiscreteSubscriptionPackage` (`src/lib/hooks/nexus/subscription/packages/dicreate/useDiscreteDominionSubscriptionPackages.tsx`, mirroring `DynamicSubscriptionPackageResponseDto`), subscription package records include:
     - Entitlement and billing state: `hasPaid`, `autoRenew`, `status`, `userSubscriptions[]` (`subscriptionId`, `subscriptionGuidId`, `subscriptionStatus`, `subscriptionHasPaid`, `subscriptionAutoRenew`, `validFrom`, `validUntil`).
     - Payment provider records: `stripeSubscriptions` (`customerId`, `externalId`, `amount`), `payStackSubscriptions` (`customerCode`), `intaSendSubscriptions`, `flutterWaveSubscriptions`, `payPalSubscriptions` (`subscriberId`), `appleSubscriptions` (`originalTransactionId`), and `mPesaSubscriptions` (`phoneNumber`, `mpesaReceiptNumber`, `checkoutRequestId`).
     - Embedded user projections: `systemUsers[]` (`RestrictedSystemUser`: `id`, `guidId`, `userName`, `email`, `phoneNumber`, `role`).
2. **Data classification:** **Learner-specific and sensitive (PII + billing/entitlement data).** Not public pricing.
3. **Intended anonymous access:** **No.** Public plan discovery uses `/api/nexus/dominion/subscription/item` (`SubscriptionItem.tsx`, `/nclex-rn`, `/nclex-pn`, `/pages/subscriptions`). `subscription/package` is consumed exclusively by authenticated learner entitlement checks (`DashboardsAccessGate.tsx`, `useExamAccessGuard.tsx`, `LearnerDashboardView.tsx`, and dashboard subscription pages).
4. **Are tenant headers (`x-site-key`, `x-site-domain`, `x-site-name`) an intended authorization mechanism?** **No.** Tenant headers identify the PrepFord site/application context, not an individual learner session.
5. **Learner identity / ownership required:** **Yes.** Each learner must only access their own subscription packages and entitlements.
6. **Sensitive fields present:** **Yes** — learner identifiers (`id`, `guidId`, `userName`, `email`, `phoneNumber`), subscription entitlements, and payment provider customer/receipt metadata.
7. **Unseen backend controls:** **Unverified Assumption / Unknown.** Because Phase I Correction directly observed `HTTP 200` returning learner-associated subscription package records with tenant headers alone (without `x-casto-line`/`x-casto-badge`), no effective learner authentication gate blocked the unauthenticated read at the hosted backend.
8. **Classification:** **CONFIRMED SECURITY VULNERABILITY** (both at the hosted backend and at the pre-Phase-J local BFF `GET` handler).

### 2.2 Endpoint 2: `/api/castoline/strata/assessment/exams/results/list/absolute?fetchtype=absolute`

1. **What information it returns (Existing Repository Evidence — DTO Contract):**
   - Per `StrataUserExamResultResponse` (`src/lib/hooks/nexus/strata/assessment/results/absolute/useAbsoluteStrataAssessmentResults.tsx`, mirroring `DynamicStrataUserExamResultResponseDto`), the `absolute` endpoint returns:
     - `users[]` (`StrataUserResultGroup`): `userId`, `userGuidId`, `userName`, `email`, and `results[]`.
     - Each `StrataExamResultItem`: `userId`, `examId`, `attemptNumber`, `score`, `percentageScore`, `grade`, `passed`, `timeTaken`, `totalAnswered`, `totalCorrect`, `totalWrong`, `answers[]` (`userAnswerData`, `isCorrect`), and `wrongQuestionRefs[]`.
2. **Data classification:** **Learner-specific and sensitive (PII + educational/assessment records).**
3. **Intended anonymous access:** **No.**
4. **Are tenant headers an intended authorization mechanism?** **No.**
5. **Learner identity / ownership required:** **Yes** — strictly scoped to the verified learner's own identity and authorized NCLEX pathway (`NCLEX_RN` or `NCLEX_PN`).
6. **Sensitive fields present:** **Yes** — `userId`, `userGuidId`, `userName`, `email`, exam scores, grades, pass/fail outcomes, and per-question answer data.
7. **Unseen backend controls:** **Unverified Assumption / Unknown.** Phase I Correction directly observed `HTTP 200` returning a `>300 KB` JSON payload to an unauthenticated `GET` with tenant headers only (zero PII persisted).
8. **Classification:** **CONFIRMED SECURITY VULNERABILITY** at the hosted backend; **AUTHORIZATION DESIGN GAP (PARTIAL)** at the pre-Phase-J local BFF (where `verifyLearnerSession(req)` blocked anonymous callers, but `filterResultPayload()` did not filter the `users[]` envelope on `fetchtype=absolute`, and client identity query parameters were not stripped). Both BFF gaps have been remediated in Phase J.

---

## 3. Evidence Provenance Separation

- **Directly Verified Findings:** Local BFF route implementations, DTO contracts in `src/lib/hooks/`, and Phase J automated unit/security test execution (`tests/phase-j-read-endpoint-security.test.ts`).
- **Existing Repository Evidence:** Phase I Correction direct HTTPS probe results (`audit_reports/PREPFORD_N_PHASE_I_CORRECTION_BACKEND_CONTRACT_VERIFICATION.md`) documenting `HTTP 200` responses from `https://explicitbackend.com` with tenant headers alone (without persisting learner records).
- **Backend-Owner Attestations:** None received to date.
- **Inferences:** Given `HTTP 200` with tenant headers alone and the exact DTO structures mirrored in PrepFord-N, both hosted endpoints currently lack server-side learner session enforcement on `/list/absolute`.
- **Unverified Assumptions:** Whether the hosted backend applies any hidden IP, rate-limit, or field-redaction filter beyond what was observed in Phase I Correction is unknown until the Backend Owner inspects the .NET controller/middleware source.
- **Outstanding External Dependencies:** Hosted .NET backend remediation and non-production verification evidence from the Backend Owner and Security Lead.
