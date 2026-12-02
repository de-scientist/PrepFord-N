# PREPFORD-N — PHASE H RELEASE GOVERNANCE PACKAGE

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(verified untouched)*
- **Target Branch / Baseline HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Remotes:**
  - `origin`: `https://github.com/de-scientist/PrepFord-N.git`
  - `upstream`: `https://github.com/rhenisstate-stack/PrepFord.git`
- **Package Date (UTC):** `2026-12-02`
- **Gate:** `G-13` — Release Governance Authorization
- **Responsible Owner:** Release Manager / Repository Owner
- **Gate Status:** **OPEN** *(Mandatory Production Release Blocker)*

> [!CAUTION]
> **Preparation Only — No Release Action Executed:** This governance package prepares authorization artifacts locally. No files have been staged, committed, or pushed; no remote pull request has been opened; and no production deployment has been initiated.

---

## 1. Gate `G-13` Governance Record

| Field | Value |
|---|---|
| **Gate ID** | `G-13` |
| **Acceptance Criteria** | Written release authorization naming approved release version/commit, target branch, PR destination, authorized reviewers, prerequisite gate sign-offs (Security, QA/Product, Infrastructure, Release Manager), deployment owner/window, and rollback owner/procedure. |
| **Evidence Source** | Local Phase G Release Manifest (`PREPFORD_N_PHASE_G_RELEASE_MANIFEST.md`), Local Phase G PR Draft (`PREPFORD_N_PHASE_G_PULL_REQUEST_DRAFT.md`), and Phase H Git baseline reconciliation. |
| **Evidence Timestamp (UTC)** | `2026-12-02` |
| **Verification Method** | Repository change-control inspection and governance completeness review. |
| **Evidence Classification** | **MISSING** *(No signed Release Manager / Repository Owner authorization received)* |
| **Responsible Owner** | Release Manager / Repository Owner |
| **Remaining Work** | Close mandatory prerequisite gates (`G-01`–`G-08`, `G-12`), assign named reviewers and deployment/rollback owners, and issue written authorization for Git release operations and deployment. |
| **Final Status** | **OPEN** |

---

## 2. Release Authorization Checklist (Awaiting Formal Sign-Off)

| # | Required Authorization Element | Proposed / Baseline Value | Sign-Off Status |
|---|---|---|---|
| 1 | Approved release version / commit | Working tree atop `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919` *(exact release commit SHA to be recorded after authorized commit)* | **PENDING** |
| 2 | Approved target branch | `main` *(or release branch per Repository Owner policy)* | **PENDING** |
| 3 | Approved PR destination | `origin` (`de-scientist/PrepFord-N`) vs. `upstream` (`rhenisstate-stack/PrepFord`) — Repository Owner must confirm | **PENDING** |
| 4 | Authorized reviewers | Proposed roles: Engineering Lead, Application Security Reviewer / Security Lead, QA Lead, Infrastructure Owner *(named individuals required)* | **PENDING** |
| 5 | Security Lead approval (`G-02`, `G-08`, `G-12`) | Required prior to merge and deployment | **OPEN (BLOCKER)** |
| 6 | QA / Product acceptance (`G-03`–`G-07`) | Required prior to merge and deployment | **BLOCKED / UNVERIFIED** |
| 7 | Infrastructure readiness (`G-01`) | Approved HTTPS/TLS backend hostname & port `8008` restriction | **OPEN (BLOCKER)** |
| 8 | Release Manager approval (`G-13`) | Final Go/No-Go authorization | **OPEN (BLOCKER)** |
| 9 | Deployment owner & approved deployment window | *To be assigned by Release Manager* (avoid active 200-minute NCLEX exam windows if session invalidation is paired) | **PENDING** |
| 10 | Rollback owner & rollback procedure | *To be assigned by Release Manager* (see Section 4) | **PENDING** |

---

## 3. Repository Change-Control & Staging Guardrails

When `G-13` authorization is eventually granted, the release engineer **must not** run `git add .` or `git add -A`. Follow the grouped staging plan in `audit_reports/PREPFORD_N_PHASE_G_RELEASE_MANIFEST.md` (plus the 8 Phase H governance reports under `audit_reports/PREPFORD_N_PHASE_H_*.md`), and strictly **exclude**:

| Excluded Path | Classification | Rule |
|---|---|---|
| `.env.local` | Sensitive local env (gitignored) | **NEVER STAGE OR COMMIT** — contains server-only `SKEW_LINE_APP_KEY` and legacy HTTP URL. |
| `.tmp-qa/browser-qa-results.json` | Temporary QA output (untracked) | **DO NOT STAGE** — machine-generated local Playwright trace referencing `127.0.0.1:3099`. |
| `.next/`, `tsconfig.tsbuildinfo`, `next-env.d.ts` | Build artifacts (gitignored) | **NEVER STAGE OR COMMIT**. |
| `C:\Users\gitau\Documents\PREform` | Reference repository | **READ-ONLY / UNTOUCHED** (`HEAD c84bb734a7a70a7bf5406f70fbabafa3c255ebde`, 0 modified files). |

The local PR draft (`audit_reports/PREPFORD_N_PHASE_G_PULL_REQUEST_DRAFT.md`) remains accurate as a local draft document and should be updated with final closed gate timestamps and commit SHAs **only after** `G-01`–`G-08` and `G-12` close.

---

## 4. Proposed Rollback Ownership & Procedure (For Release Manager Approval)

- **Rollback Owner:** *To be designated by Release Manager prior to deployment.*
- **Application Rollback Procedure:**
  1. Revert deployment to the last known-good build artifact (commit `345431e4` only if `G-02` logging exposure is mitigated by platform log redaction, or to a patched maintenance/rollback build that retains Phase C/D logging hygiene).
  2. **Important Security Constraint:** Do **not** roll back to a revision that re-introduces raw credential/session-token logging (`10644baf`..`345431e4`) without explicit Security Lead emergency waiver and disabled request-body logging.
  3. Keep `SKEW_LINE_DOTNET_BASE_URL` on the approved HTTPS endpoint; do **not** revert production traffic to plaintext `http://108.61.9.189:8008`.
  4. Verify `/api/system/backends`, `/api/auth/session`, and RN/PN dashboard health immediately after rollback.
