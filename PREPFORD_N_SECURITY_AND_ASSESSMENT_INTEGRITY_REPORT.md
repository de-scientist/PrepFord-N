# PREPFORD-N — SECURITY AND ASSESSMENT INTEGRITY REPORT

---

## 1. Security Controls Verified

| Control | Implementation | Verification |
|---|---|---|
| **Server-Only Credentials** | `x-site-key` (`SKEW_LINE_APP_KEY`), `GEMINI_API_KEY`, `x-casto-line`, `x-casto-badge` remain server-side in BFF routes. | `AI-01`, `Decision A`, `SEC-01`, `SEC-02` |
| **HTTPS Transport Policy** | `validateBackendBaseUrl()` enforces `https://` in production; `SKEW_LINE_DOTNET_BASE_URL` in `.env.local` is a single `https://` URL. | `HTTPS-01`..`HTTPS-07` |
| **No-Redirect Credential Forwarding** | Auth, session, recovery, content, assessment, and support BFF routes use `redirect: "manual"` and fail closed on `3xx`. | `DEF-02`, `OWN-01`, `LJ-01`..`LJ-05` |
| **Authoritative Session & Admin Auth** | `verifyLearnerSession` and `verifyCatalogueMutationAuthorization` now query `/api/castoline/system/user/list/current` (verified `401` on live backend without headers) and unwrap `{ user \| data }`. | `AUTH-01`, `SEC-03`, `LJ-01`, `LJ-04` |
| **Support Message Isolation** | `/api/auth/support/message` enforces `verifyLearnerSession`, restricts `GET` `fetchtype` to `current\|distinct\|relative`, and returns `405` on `DELETE`. | `LJ-05` |
| **Non-Learner Route Exclusion** | All 503 `SkewLine*` admin routes, 9 `CastoLineSystemServer` infra routes, `/developer/seed`, and payment webhooks are excluded from learner BFF flows. | `PREPFORD_N_COMPLETE_BACKEND_ROUTE_INTEGRATION_MATRIX.md` |

---

## 2. Assessment Integrity & F-02 Disposition

- **Exam Mode Secrecy:** Answer keys, rationales, and matrix correctness are stripped in Exam Mode and unsubmitted Review Mode (`KEY-01`..`KEY-04`, `TUTOR-01`, `REVIEW-01`).
- **Anti-Forgery & SATA Validation:** `exam/upserts` rejects client-forged scores, correctness, and identity fields (`SCORE-01`, `SCORE-02`, `SATA-01`).
- **F-02 — LIVE ASSESSMENT INTEGRITY:** **OPEN**. Live authenticated RN and PN question delivery, server-issued attempt creation, server-authoritative timer/scoring, and results persistence could not be executed because authorized live learner test credentials are not provisioned in the environment.
