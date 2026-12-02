# PREPFORD-N — PHASE G PULL REQUEST DRAFT

> [!IMPORTANT]
> **LOCAL DRAFT ONLY:** No remote pull request has been opened, and no files have been staged, committed, or pushed. Publishing this PR requires separate release governance and Git authorization after mandatory blockers (`G-01`–`G-06`, `G-12`, `G-13`) are resolved.

---

## Proposed PR Title

`feat(prepford-n): Phase C–G security hardening, NCLEX-RN/PN learner platform, and release-gate verification`

## Base / Target

- **Base Commit:** `345431e4d69bee9d1cd06da3bfc0e96b08d25919` (`main`)
- **Supported Pathways:** `NCLEX-RN` (`NCLEX_RN`) and `NCLEX-PN` (`NCLEX_PN`) only

---

## 1. Executive Summary

This release candidate consolidates Phases C through G for PrepFord-N:
- **Phase C (Security Remediation):** Eliminated raw credential/token logging across auth/user routes (`SEC-01`, `SEC-02`), enforced admin authorization on 15 catalogue mutation routes (`SEC-03`), fixed subscription item `parentTableName` defaulting (`DEF-01`), hardened session 302/HTML fail-closed behavior (`DEF-02`), enforced strict NCLEX-only assessment filtering (`DEF-03`), and normalized exam contracts (`DEF-04`).
- **Phase D (Transport & Session Hardening):** Added centralized HTTPS transport validation (`src/lib/config/backendTransport.ts`) rejecting plain HTTP in `NODE_ENV=production` with zero fallback, added `redirect: "manual"` on sensitive auth/session proxies, sanitized `/api/system/backends` to never expose raw URLs/IPs, hardened security response headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `CSP frame-ancestors 'none'`), hardened `x-site-session` (`HttpOnly`, `Secure` in prod), and authored TLS, historical-log, and session incident runbooks.
- **Phase E (NCLEX-RN & NCLEX-PN Learner Platform):** Implemented distinct RN (6-step NCJMM, RN Client Needs) and PN (4-step PN cycle, 8 PN Client Needs) dashboards with full structural parity, honest unavailable-vs-0% readiness states, server-side learner ownership & pathway isolation (`src/lib/auth/learnerAuthorization.ts`), DIY Custom Test launcher preserving backend subscription gates, Study Hub + protected document viewer + media path-traversal protection, honest CAT `Backend Pending` disclosure, and canonical SM-2 flashcards with honest HTTP `501` / `In-Session SM-2 Mode`.
- **Phase F (Independent Verification & Defect Remediation):** Independently audited the full tree and remediated 9 defects (`DEF-F-01`–`DEF-F-09`), including critical authorization gaps on `/api/auth/account/destroy` and `/api/users/seed`, admin auth on 9 Strata institution/main routes, auth-support logging hygiene, duplicate `<main>` landmark removal, and modal focus restoration.
- **Phase G (External Dependency Closure & Release Governance):** Re-verified all automated tests, production build, and local browser QA cleanly; verified external blockers (`G-01` HTTPS/TLS, `G-02` historical log incident closure, `G-03`–`G-06` live authenticated RN/PN/subscription journeys) remain open with external owners and prepared this release governance package.

---

## 2. Verification Status Matrix (Explicitly Classified)

| Area | Classification | Evidence |
|---|---|---|
| Automated unit, security, isolation, SM-2 & parity suite (`npm test`) | **Independently Verified (PASS)** | `64 / 64` passed (`0` failed, `0` skipped, exit `0`, `13.25s`). |
| TypeScript (`npx tsc --noEmit`), ESLint (`npm run lint`), `git diff --check` | **Independently Verified (PASS)** | Exit `0` on all three (`0` TS errors, `0` ESLint warnings/errors, clean diff). |
| Production build (`npm run build`) | **Independently Verified (PASS)** | Exit `0`, compiled in `108s`, `436/436` routes generated, Middleware `34.6 kB`. |
| Unauthenticated UI, security headers, BFF auth/401/403, RN/PN differentiation, SM-2, CAT honesty & 5 responsive viewports (`npm run qa:browser`) | **Verified Only in Local Browser (PASS)** | `23 / 23` executable checks passed (`0` failed, `0` page errors, `0` unexpected 5xx, `phaseDHttpsGuard500=177`, exit `0`, `105.76s`). |
| Hosted `.NET` HTTPS/TLS migration (`G-01`) | **Blocked by External Dependency (OPEN)** | `.env.local` still points to `http://108.61.9.189:8008`; raw IPv4 TLS handshake failed (`ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR`); no approved HTTPS hostname supplied. |
| Historical log incident audit/purge (`G-02`) | **Blocked by External Dependency (OPEN)** | No external log-sink audit or Security Lead closure evidence supplied. |
| Live authenticated RN, PN & Subscribed/Unsubscribed journeys (`G-03`–`G-06`) | **Not Verified / Blocked** | `AUTH-RN-01` and `AUTH-PN-01` recorded `UNEXECUTED`; non-production QA credentials not supplied and `G-01` blocks plain HTTP in production mode. |
| CAT IRT & SM-2 backend persistence (`G-10`, `G-11`) | **Not Implemented on Backend (Non-Blocking)** | Honest `Backend Pending` (CAT) and HTTP `501` / `In-Session SM-2 Mode` (SM-2) verified. |

---

## 3. Known Architectural Trade-Offs

- **Non-`HttpOnly` Session Cookies:** `skew_blanc_session_line` and `skew_blanc_session_badge` remain JS-readable (`SameSite=Strict`, `Secure` in production, 24h expiry) because browser `apiFetch()` attaches `x-casto-line` and `x-casto-badge` headers. Requires Security Lead risk acceptance or scheduled follow-up `HttpOnly` BFF-cookie migration (`G-12`).

---

## 4. Pre-Merge & Pre-Deployment Checklist

- [ ] `G-01`: Infrastructure Owner completes `.NET` HTTPS/TLS migration and verifies `GET /api/system/backends` reports `productionCompliant: true`.
- [ ] `G-02`: Security Lead + Infrastructure Owner sign off historical log incident closure.
- [ ] `G-03` & `G-04`: QA executes `npm run qa:browser` with non-production RN & PN credentials against the verified HTTPS backend (`AUTH-RN-01`, `AUTH-PN-01` = `PASS`).
- [ ] `G-05` & `G-06`: QA verifies subscribed DIY launch succeeds and unsubscribed DIY launch is rejected server-side.
- [ ] `G-07`: Live authenticated cross-pathway & cross-learner isolation confirmed.
- [ ] `G-12`: Security Lead signs off security revalidation & non-`HttpOnly` cookie trade-off disposition.
- [ ] `G-13`: Release Manager authorizes Git staging (excluding `.env.local` and `.tmp-qa/`), commit, push, PR publication, and deployment.
