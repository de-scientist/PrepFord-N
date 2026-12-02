# PREPFORD-N — PHASE I CORRECTION: BACKEND REACHABILITY REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Reference Repository:** `C:\Users\gitau\Documents\PREform` *(untouched)*
- **Branch / HEAD:** `main` @ `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Canonical Backend URL:** `https://explicitbackend.com`
- **Primary Health Endpoint:** `https://explicitbackend.com/health`
- **Verification Window (UTC):** `2026-12-02T10:24:20Z` – `2026-12-02T10:27:40Z`

---

## 1. Health Endpoint Reachability Ledger (Direct Observations)

All probes used strict TLS certificate verification (`rejectUnauthorized: true`, no `-k`, no HTTP fallback, no raw IP substitution, manual redirect handling).

| Probe ID | Timestamp (UTC) | Client / Trust Store | Endpoint | HTTP Status | Redirect | TLS Result | Hostname Match | Cert Validity | Content-Type | Sanitized Response Summary | Latency | Reproducible? |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `HLTH-01` | `2026-12-02T10:24:22.201Z` | Node.js `https` (Default CA Store) | `GET https://explicitbackend.com/health` | `200 OK` | None | `TLSv1.3` (`authorized: true`) | Exact (`DNS:explicitbackend.com`) | Valid (`82` days remaining) | `application/json; charset=utf-8` | JSON string `"healthy"` (`via: 1.1 Caddy`, `server: Kestrel`) | `810ms` | Yes |
| `HLTH-02` | `2026-12-02T10:24:22.457Z` | Node.js `https` (Default CA Store) | `GET https://explicitbackend.com/health` | `200 OK` | None | `TLSv1.3` (`authorized: true`) | Exact (`DNS:explicitbackend.com`) | Valid (`82` days remaining) | `application/json; charset=utf-8` | JSON string `"healthy"` (`via: 1.1 Caddy`, `server: Kestrel`) | `255ms` | Yes |
| `HLTH-03` | `2026-12-02T10:24:05Z` | Windows PowerShell `Invoke-WebRequest` (OS Trust Store) | `GET https://explicitbackend.com/health` | `200 OK` | None (`-MaximumRedirection 0`) | Validated by Windows OS trust store | Exact (`explicitbackend.com`) | Valid | `application/json; charset=utf-8` | JSON string `"healthy"` (`server: Kestrel`) | `<2s` | Yes |

No credentials, cookies, authorization headers, or sensitive response data were transmitted or recorded.

---

## 2. Routing & Reverse-Proxy Observations

- **Reverse Proxy:** Confirmed `via: 1.1 Caddy` with HTTP/3 advertisement (`alt-svc: h3=":443"; ma=2592000`).
- **Upstream Application Server:** Confirmed `server: Kestrel` (.NET backend).
- **Dual-Stack / NAT64 Network Observation:** On the local test workstation, DNS returned both IPv4 `108.61.9.189` and a NAT64-synthesized IPv6 address (`64:ff9b::6c3d:9bd`). Two initial Node.js probes experienced a transient `ETIMEDOUT` before IPv4 connections succeeded consistently in `223ms–810ms`. Subsequent probes over IPv4 and Windows `Invoke-WebRequest` succeeded reliably. This is a client-network NAT64 observation and does not indicate backend downtime, though production hosting environments should verify IPv4/IPv6 connectivity to `explicitbackend.com`.

---

## 3. Separation of Verification Outcomes

Per Phase I Correction governance, backend HTTPS reachability is strictly separated from downstream integration and acceptance outcomes:

| Outcome Level | Status | Basis |
|---|---|---|
| 1. Hosted backend HTTPS availability | **VERIFIED** | `Direct Observation` (`HLTH-01`–`HLTH-03` returned `200 OK` `"healthy"` over strict TLS 1.3). |
| 2. Application production configuration readiness | **PARTIALLY VERIFIED** | `Direct Observation` (App code is HTTPS-ready; `.env.local` still points to `http://108.61.9.189:8008`; production env config unverified). |
| 3. Successful application-to-backend integration | **PARTIALLY VERIFIED** | `Direct Observation` (Remote read-only API contracts verified directly against `https://explicitbackend.com`; live Next.js BFF runtime under HTTPS production config not yet executed). |
| 4. Successful authenticated learner workflows | **BLOCKED BY CREDENTIALS** | `Missing Evidence` (No approved non-production RN, PN, subscribed, unsubscribed, or Learner A/B accounts supplied). |

---

## 4. Legacy Plaintext Port `8008` Note

- **Inherited Evidence (`2026-12-02T09:56:24Z`):** `http://108.61.9.189:8008/health` previously returned `HTTP 200` (`"healthy"`).
- **Status:** Unresolved external infrastructure item. Reaching `https://explicitbackend.com/health` does not verify that port `8008` has been firewalled or disabled. Infrastructure Owner confirmation remains mandatory before `G-01` can close.
