# PREPFORD-N — PHASE I LIVE ISOLATION VERIFICATION

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(verified untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Review Timestamp (UTC):** `2026-12-02T09:56:04Z`
- **Gate Covered:** `G-07` (Live Pathway & Learner Isolation)
- **Responsible Owners:** QA / Product Owner + Security Lead + Backend Owner
- **Evidence Classification:** **PARTIALLY VERIFIED** *(Automated BFF/unit isolation tests `VERIFIED`; Live authenticated RN/PN and Learner A/B probes `MISSING`)*
- **Gate Status:** **UNVERIFIED (BLOCKER)**

---

## 1. Execution Prerequisites Check

| Prerequisite | Status | Verification Method |
|---|---|---|
| Approved production HTTPS backend (`G-01`) | **MISSING (`G-01` OPEN)** | `.env.local` still points to plaintext `http://108.61.9.189:8008`. |
| Controlled non-production RN & PN accounts | **MISSING** | `QA_RN_EMAIL present: False`, `QA_PN_EMAIL present: False`. |
| Controlled non-production Learner A & Learner B accounts | **MISSING** | `QA_LEARNER_A_EMAIL present: False`, `QA_LEARNER_B_EMAIL present: False`. |

Per Phase I governance, `G-07` **must remain `UNVERIFIED`** until live authenticated evidence supplements the existing automated checks. No production learner records were accessed or modified.

---

## 2. Live Cross-Pathway & Cross-Learner Isolation Matrix

| # | Isolation Scenario | Data Domains Covered | Local Unit/BFF Baseline | Live Authenticated Status | Classification |
|---|---|---|---|---|---|
| 1 | RN-to-PN access attempts | Assessment/result, DIY records, Flashcards, Review history, Study documents, Subscriptions | `VERIFIED` (`ISO-01`, `ISO-02`, `ISO-03`, `STUDY-01`, `SM2-02`) | **UNEXECUTED (BLOCKED)** | `PARTIALLY VERIFIED` |
| 2 | PN-to-RN access attempts | Assessment/result, DIY records, Flashcards, Review history, Study documents, Subscriptions | `VERIFIED` (`ISO-01`, `ISO-02`, `ISO-03`, `STUDY-01`, `SM2-02`) | **UNEXECUTED (BLOCKED)** | `PARTIALLY VERIFIED` |
| 3 | Learner A accessing Learner B's records | Assessment/result, DIY records, Flashcards, Review history, Study documents, Subscriptions, Account destroy | `VERIFIED` (`ISO-02`, `DEF-F-01`, `DEF-F-04`) | **UNEXECUTED (BLOCKED)** | `PARTIALLY VERIFIED` |
| 4 | Learner B accessing Learner A's records | Assessment/result, DIY records, Flashcards, Review history, Study documents, Subscriptions, Account destroy | `VERIFIED` (`ISO-02`, `DEF-F-01`, `DEF-F-04`) | **UNEXECUTED (BLOCKED)** | `PARTIALLY VERIFIED` |

### Domain-Level Live Verification Status (HTTP Status + Response Body Inspection)

| Data Domain | Live HTTP Status Check | Live Response-Body Non-Disclosure Check | Status |
|---|---|---|---|
| Assessment / result access | **UNEXECUTED** | **UNEXECUTED** | `MISSING` |
| DIY records | **UNEXECUTED** | **UNEXECUTED** | `MISSING` |
| Flashcard records | **UNEXECUTED** | **UNEXECUTED** | `MISSING` |
| Review history | **UNEXECUTED** | **UNEXECUTED** | `MISSING` |
| Study documents | **UNEXECUTED** | **UNEXECUTED** | `MISSING` |
| Subscription entitlements | **UNEXECUTED** | **UNEXECUTED** | `MISSING` |

---

## 3. Exact Closure Criteria

1. Close `G-01` (approved HTTPS backend) and supply controlled non-production RN, PN, Learner A, and Learner B accounts via a secure channel.
2. Execute all four cross-pathway and cross-learner probe matrices across all six data domains against the live HTTPS backend.
3. Verify **both** HTTP status codes (strict fail-closed rejection) **and** sanitized response bodies (confirming zero unauthorized data leakage even if an unexpected HTTP status occurs).
