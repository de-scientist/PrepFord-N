# PREPFORD-N — PHASE I HTTPS & INFRASTRUCTURE VERIFICATION

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(verified untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Verification Timestamp (UTC):** `2026-12-02T09:56:24Z`
- **Gate Covered:** `G-01` (Production HTTPS/TLS Migration)
- **Responsible Owner:** Infrastructure Owner
- **Evidence Classification:** **PARTIALLY VERIFIED** *(Application transport guard `VERIFIED`; External HTTPS hostname, trusted CA TLS cert, HTTPS `/health` & API contracts `MISSING`; Port `8008` restriction `FAILED`)*
- **Gate Status:** **OPEN (BLOCKER)**

---

## 1. Prerequisite Check

| # | Infrastructure Prerequisite | Supplied? | Verification Observation |
|---|---|---|---|
| 1 | Approved production backend HTTPS hostname | **No (`MISSING`)** | No approved FQDN supplied via documentation, environment (`APPROVED_HTTPS_HOST=False`, `PROD_API_BASE_URL=False`), or `.env.local`. |
| 2 | Trusted CA-issued TLS certificate | **No (`MISSING`)** | No hostname or certificate bundle supplied; strict TLS probe against legacy raw IP `https://108.61.9.189:443/health` failed (`EPROTO` / `tlsv1 alert internal error`, SSL alert `80`). |
| 3 | HTTPS `/health` endpoint | **No (`MISSING`)** | Cannot be verified without an approved HTTPS hostname. |
| 4 | Backend API contract availability over HTTPS | **No (`MISSING`)** | Cannot be verified without an approved HTTPS hostname. |
| 5 | Port `8008` restriction evidence | **No (`FAILED`)** | Independent read-only probe confirmed legacy plaintext `http://108.61.9.189:8008/health` remains externally accessible (`HTTP 200`, `server: Kestrel`, body `"healthy"`). |
| 6 | Approved production environment configuration | **No (`MISSING`)** | `.env.local` still configures `SKEW_LINE_DOTNET_BASE_URL = http://108.61.9.189:8008` (`SKEW_LINE_ACTIVE_BACKEND = dotnet`). |

---

## 2. Twelve-Point Phase I-A Verification Ledger

| # | Verification Requirement | Result | Classification | Evidence Source & Verification Method |
|---|---|---|---|---|
| 1 | DNS resolution (approved hostname) | **BLOCKED** | `MISSING` | No approved production HTTPS hostname supplied. |
| 2 | TLS 1.2/1.3 negotiation | **BLOCKED** | `MISSING` | Strict TLS probe (`rejectUnauthorized: true`) cannot run against an unsupplied FQDN; raw IP `https://108.61.9.189:443/health` returned `EPROTO` (`tlsv1 alert internal error`, `469ms`) at `2026-12-02T09:56:24Z`. |
| 3 | Certificate chain validity | **BLOCKED** | `MISSING` | Dependent on item 1 & 2. |
| 4 | Certificate hostname / SAN matching | **BLOCKED** | `MISSING` | Raw IP is not a valid substitute for hostname-based TLS verification. |
| 5 | Certificate expiry and issuer | **BLOCKED** | `MISSING` | Dependent on item 1 & 2. |
| 6 | Strict certificate verification | **VERIFIED (App Code) / BLOCKED (Live)** | `PARTIALLY VERIFIED` | `npm test` (`HTTPS-05`) confirmed zero TLS verification bypasses in `src/`; live strict verification pending approved hostname. |
| 7 | HTTPS `/health` response | **BLOCKED** | `MISSING` | No approved HTTPS hostname supplied. |
| 8 | Required .NET backend API contracts over HTTPS | **BLOCKED** | `MISSING` | No approved HTTPS hostname supplied. |
| 9 | Redirect behavior | **VERIFIED (App Code) / BLOCKED (Live)** | `PARTIALLY VERIFIED` | `npm test` (`HTTPS-06`, `SESS-01`) verified `redirect: "manual"` and cross-origin / HTTPS-to-HTTP downgrade rejection in BFF code; live HTTPS redirect check pending `G-01`. |
| 10 | Production environment HTTPS configuration | **FAILED / MISSING** | `MISSING` | Safe `.env.local` metadata check confirmed `SKEW_LINE_DOTNET_BASE_URL` remains `http://108.61.9.189:8008` (`productionCompliant: false`). |
| 11 | Port `8008` external accessibility & restriction evidence | **FAILED** | `FAILED` | Independent read-only Node.js HTTP probe at `2026-12-02T09:56:24Z` to `http://108.61.9.189:8008/health` returned **HTTP 200** (`server: Kestrel`, `content-type: application/json; charset=utf-8`, body `"healthy"`, `552ms`). |
| 12 | Application production transport guard behavior | **VERIFIED** | `VERIFIED` | Direct inspection of `src/lib/config/backendTransport.ts` and fresh `npm test` (`HTTPS-01`..`HTTPS-04`, `HTTPS-07`) confirmed production strictly rejects plaintext `http:` and missing config with zero fallback. |

---

## 3. Change-Control Attestation

- Strict TLS validation (`rejectUnauthorized: true`) was maintained on all probes.
- No raw IP address was accepted as a substitute for hostname-based TLS.
- Zero modifications were made to infrastructure, DNS, firewall rules, certificates, `.env.local`, or application source code.

---

## 4. Exact Closure Criteria & Required Owner Actions

**Accountable Owner:** Infrastructure Owner

`G-01` may be marked **CLOSED** only after all of the following are supplied and independently verified:
1. Approved production backend HTTPS hostname (FQDN) with valid DNS resolution.
2. Trusted CA-issued TLS certificate passing strict TLS 1.2/1.3, chain, SAN/hostname, and expiry validation.
3. Live HTTPS `/health` returning `200` and required .NET backend API contracts reachable over HTTPS with safe redirect behavior.
4. Verified restriction/closure of external plaintext port `8008` (independent probe confirms non-accessibility or authorized network restriction evidence).
5. Approved production environment configuration pointing `SKEW_LINE_DOTNET_BASE_URL` to the verified HTTPS origin (`productionCompliant: true`).
