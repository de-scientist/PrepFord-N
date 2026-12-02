# PREPFORD-N — PHASE I POST-TLS SECURITY REVALIDATION

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(verified untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Review Timestamp (UTC):** `2026-12-02T09:58:03Z`
- **Gates Covered:** `G-08` (Post-TLS Security Revalidation), `G-12` (Security Lead Approval)
- **Responsible Owners:** Security Lead + Application Security Reviewer
- **Evidence Classification:** **PARTIALLY VERIFIED** *(Local security regression suite `VERIFIED`; Post-`G-01` live TLS security revalidation & Security Lead cookie/G-12 disposition `MISSING`)*
- **Gate Statuses:** `G-08`: **CLOSED — LOCAL ONLY; POST-TLS PENDING (BLOCKER)** | `G-12`: **OPEN (BLOCKER)**

---

## 1. Gate Precondition Check

Per Phase I-G governance:
> *"Only begin after G-01 has been verified."*

Because `G-01` remains **OPEN** (no approved HTTPS hostname, no CA-issued TLS certificate, `.env.local` still configured with `http://108.61.9.189:8008`, and port `8008` still responding `HTTP 200`), **live post-TLS security revalidation is BLOCKED / UNEXECUTED**.

Local application security controls were freshly re-verified via `npm test` (`64/64` passed, exit `0`) on the unchanged working tree.

---

## 2. Twelve-Point Security Revalidation Matrix

| # | Security Control | Local Automated / Code Status | Post-`G-01` Live HTTPS Status | Classification |
|---|---|---|---|---|
| 1 | TLS certificate and hostname validation | `VERIFIED` (`HTTPS-05` zero bypasses in `src/`) | **BLOCKED (`G-01` OPEN)** | `PARTIALLY VERIFIED` |
| 2 | Production HTTP rejection | `VERIFIED` (`HTTPS-01`..`HTTPS-04`, `backendTransport.ts`) | **BLOCKED (`G-01` OPEN)** | `PARTIALLY VERIFIED` |
| 3 | Redirect safety (`redirect: "manual"`, no cross-origin/downgrade) | `VERIFIED` (`HTTPS-06`, `SESS-01`) | **BLOCKED (`G-01` OPEN)** | `PARTIALLY VERIFIED` |
| 4 | Sensitive header forwarding restrictions (`x-site-key`, `x-casto-line`, `x-casto-badge`) | `VERIFIED` (`SESS-01`, `Decision A`) | **BLOCKED (`G-01` OPEN)** | `PARTIALLY VERIFIED` |
| 5 | Sensitive logging hygiene | `VERIFIED` (`SEC-01`, `SEC-02`, `SESS-02`, `DEF-F-02`, `DEF-F-04`, `DEF-F-08`) | **BLOCKED (`G-01` OPEN)** | `PARTIALLY VERIFIED` |
| 6 | Admin authorization on privileged routes | `VERIFIED` (`SEC-03`, `DEF-F-03`, `DEF-F-06`, `DEF-F-07`) | **BLOCKED (`G-01` OPEN)** | `PARTIALLY VERIFIED` |
| 7 | Learner ownership checks | `VERIFIED` (`ISO-02`, `DEF-F-01`, `DEF-F-04`) | **BLOCKED (`G-01` OPEN & `G-07` UNVERIFIED)** | `PARTIALLY VERIFIED` |
| 8 | RN/PN pathway isolation | `VERIFIED` (`ISO-01`..`03`, `STUDY-01`, `SM2-02`) | **BLOCKED (`G-01` OPEN & `G-07` UNVERIFIED)** | `PARTIALLY VERIFIED` |
| 9 | Session lifecycle | `VERIFIED` (`SESS-03`) | **BLOCKED (`G-01` OPEN & `G-03`/`G-04` BLOCKED)** | `PARTIALLY VERIFIED` |
| 10 | Cookie attributes | `VERIFIED` (`SESS-04`, `generateSystemUserSessionCookies.ts`, `src/middleware.ts`) | **BLOCKED (`G-01` OPEN)** | `PARTIALLY VERIFIED` |
| 11 | Security response headers (`X-Frame-Options`, CSP `frame-ancestors`, `nosniff`, `Referrer-Policy`) | `VERIFIED` (`SESS-04`, `next.config.ts`) | **BLOCKED (`G-01` OPEN)** | `PARTIALLY VERIFIED` |
| 12 | Authentication and logout behavior | `VERIFIED` (`SEC-01`, `SESS-01`, `SESS-03`) | **BLOCKED (`G-01` OPEN & `G-03`/`G-04` BLOCKED)** | `PARTIALLY VERIFIED` |

---

## 3. Non-`HttpOnly` Session-Cookie Risk Disposition Status

The existing non-`HttpOnly` session-cookie architecture was **preserved untouched** per Phase I change-control rules:
- `skew_blanc_session_line`: Client-readable (`HttpOnly: No`), `Secure` in production, `SameSite=Strict`, 24-hour lifetime.
- `skew_blanc_session_badge`: Client-readable (`HttpOnly: No`), `Secure` in production, `SameSite=Strict`, 24-hour lifetime.
- `x-site-session` (`src/middleware.ts`): `HttpOnly: Yes`, `Secure` in production, `SameSite=Lax`.

| Field | Status |
|---|---|
| Formal Risk Decision (`Accepted` / `Accepted with conditions` / `Requires remediation`) | **MISSING (Not supplied by Security Lead)** |
| Accountable Risk Owner | **MISSING** |
| Conditions Imposed | **MISSING** |
| Review / Expiry Date | **MISSING** |

---

## 4. Gate `G-12` — Security Lead Approval Status

No formal Security Lead approval covering the required domains (historical log incident, session revocation, credential rotation, session-cookie trade-off, TLS security posture, authorization & isolation, accepted residual risks, and required conditions/review dates) has been supplied.

- **`G-12` Classification:** `MISSING`
- **`G-12` Status:** **OPEN (BLOCKER)**
