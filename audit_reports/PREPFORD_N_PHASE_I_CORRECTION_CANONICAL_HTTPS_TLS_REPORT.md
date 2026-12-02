# PREPFORD-N — PHASE I CORRECTION: CANONICAL HTTPS & TLS VERIFICATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Verification Date / Timestamp (UTC):** `2026-12-02T10:24:20Z` – `2026-12-02T10:24:22Z`
- **Canonical Backend Hostname Tested:** `https://explicitbackend.com`
- **Gate Covered:** `G-01` (Production HTTPS/TLS Migration)
- **Verification Scope:** Read-only DNS, strict TLS handshake, certificate chain, SAN, protocol, and HTTPS health endpoint verification. Zero infrastructure, DNS, Caddy, firewall, `.env.local`, or application source changes were made.

---

## 1. Correction Summary (Superseding Raw-IP TLS Error Interpretation)

The prior Phase I report (`PREPFORD_N_PHASE_I_HTTPS_INFRASTRUCTURE_VERIFICATION.md`, `2026-12-02T09:56:24Z`) tested the raw IP address `https://108.61.9.189:443/health` and recorded `EPROTO` (`tlsv1 alert internal error`, SSL alert `80`).

**Direct Observation:** DNS resolution confirms `explicitbackend.com` resolves to `108.61.9.189` (the same underlying server). Because Caddy selects certificates via Server Name Indication (SNI), connecting directly to the raw IP without the `explicitbackend.com` SNI triggers an SNI mismatch alert (`EPROTO`). Testing the raw IP is **not** valid proof of an invalid TLS configuration.

When verified against the canonical hostname **`https://explicitbackend.com`** with strict certificate validation enabled (`rejectUnauthorized: true`, system trusted root stores, zero `-k` or TLS overrides, zero HTTP fallback), **HTTPS and TLS 1.3 validate cleanly**.

---

## 2. Direct Verification Results (`https://explicitbackend.com`)

| # | Check | Result | Evidence Classification | Direct Observation |
|---|---|---|---|---|
| 1 | DNS Resolution (`explicitbackend.com`) | **PASS** | `Direct Observation` | IPv4 `A`: `108.61.9.189`; IPv6 `AAAA` (local NAT64 synthesis): `64:ff9b::6c3d:9bd`. |
| 2 | HTTPS Connectivity (Port 443) | **PASS** | `Direct Observation` | TCP + TLS handshake succeeded (`560ms`) against `explicitbackend.com:443`. |
| 3 | Strict Certificate Chain Validation (Node CA Store) | **PASS** | `Direct Observation` | `tls.connect({ servername: "explicitbackend.com", rejectUnauthorized: true })` returned `authorized: true`, `authorizationError: null`. |
| 4 | Strict Certificate Chain Validation (Windows OS Trust Store) | **PASS** | `Direct Observation` | `Invoke-WebRequest -Uri "https://explicitbackend.com/health" -MaximumRedirection 0 -UseBasicParsing` returned `200 OK` without certificate warnings or overrides. |
| 5 | Certificate Hostname / SAN Validation | **PASS** | `Direct Observation` | Subject `CN=explicitbackend.com`; SAN `DNS:explicitbackend.com` (exact canonical hostname match). |
| 6 | Certificate Issuer & Trust Chain | **PASS** | `Direct Observation` | Leaf issued by **Let's Encrypt (`CN=YE2, O=Let's Encrypt, C=US`)** → `ISRG Root YE` → `ISRG Root X2` → `ISRG Root X1` (trusted root). |
| 7 | Certificate Validity Period & Expiry | **PASS** | `Direct Observation` | Valid from `Nov 25 07:51:57 2026 GMT` to `Feb 23 07:51:56 2027 GMT` (**82 days remaining** as of `2026-12-02T10:24:20Z`). Serial: `063A07476EF50790F23C9CB1E5E6F9E27D81`. |
| 8 | TLS Protocol & Cipher Negotiation | **PASS** | `Direct Observation` | Negotiated **`TLSv1.3`** with cipher **`TLS_AES_128_GCM_SHA256`**. |
| 9 | HTTPS Health Endpoint (`GET /health`) | **PASS** | `Direct Observation` | `HTTP 200 OK`, `content-type: application/json; charset=utf-8`, `via: 1.1 Caddy`, `server: Kestrel`, body `"healthy"`. Reproducible across consecutive probes (`810ms`, `255ms`). |
| 10 | Redirect Behavior (`GET /health`) | **PASS** | `Direct Observation` | No redirect (`HTTP 200` directly; `Location` header absent). |

### Certificate Chain Fingerprint Summary (Direct Observation)

1. **Leaf:** `CN=explicitbackend.com` | Issuer: `Let's Encrypt YE2` | SHA-256: `86:40:C7:AA:4B:07:07:AC:68:8B:F6:55:60:30:C0:46:2D:28:37:5C:D0:86:E6:81:C7:BA:8C:B9:3E:89:AB:97`
2. **Intermediate 1:** `CN=YE2, O=Let's Encrypt, C=US` | Issuer: `ISRG Root YE` | Valid to `Sep 2 23:59:59 2028 GMT`
3. **Intermediate 2:** `CN=Root YE, O=ISRG, C=US` | Issuer: `ISRG Root X2` | Valid to `Sep 2 23:59:59 2032 GMT`
4. **Cross-Signed Root:** `CN=ISRG Root X2` | Issuer: `ISRG Root X1` | Valid to `Sep 2 23:59:59 2032 GMT`
5. **Trust Anchor:** `CN=ISRG Root X1, O=Internet Security Research Group, C=US` | Valid to `Jun 4 11:04:38 2035 GMT`

### Observed Response Headers Note (Non-Sensitive)
- Observed headers on `GET https://explicitbackend.com/health`: `alt-svc: h3=":443"; ma=2592000`, `content-type: application/json; charset=utf-8`, `server: Kestrel`, `via: 1.1 Caddy`.
- **Observation for Security Lead / Infrastructure Owner:** No `Strict-Transport-Security` (HSTS) header was returned on `/health`. While TLS 1.3 is active on port 443, HSTS posture should be reviewed during `G-08` / `G-12` sign-off.

---

## 3. Legacy Plaintext Port `8008` Status (Inherited Evidence — Unresolved)

- **Inherited Evidence (`PREPFORD_N_PHASE_I_HTTPS_INFRASTRUCTURE_VERIFICATION.md`, `2026-12-02T09:56:24Z`):** `GET http://108.61.9.189:8008/health` returned **`HTTP 200`** (`server: Kestrel`, `content-type: application/json; charset=utf-8`, body `"healthy"`).
- **Governance Boundary:** The application team does not have server, Caddy, or firewall administration access and did not attempt remote administration or port modification.
- **Assessment:** Availability of `https://explicitbackend.com` does **not** prove that external plaintext port `8008` has been restricted or closed. Plaintext exposure on port `8008` remains **UNRESOLVED** pending Infrastructure Owner confirmation and verification.

---

## 4. Gate `G-01` Impact

- **Canonical HTTPS / TLS Verification:** **VERIFIED** (`Direct Observation`)
- **Application Production Transport Guard:** **VERIFIED** (`Direct Observation` + `Inherited Evidence`)
- **Legacy Port `8008` Restriction:** **FAILED / UNVERIFIED** (`Inherited Evidence`; Infrastructure Owner action required)
- **Production Environment Configuration (`SKEW_LINE_DOTNET_BASE_URL`):** **MISSING / NOT UPDATED** (`Direct Observation`: `.env.local` still references `http://108.61.9.189:8008`; approved production env config unverified)
- **Overall `G-01` Status:** **OPEN (BLOCKER) — PARTIALLY VERIFIED** *(cannot be marked fully closed until port `8008` restriction and production HTTPS environment configuration are verified).*
