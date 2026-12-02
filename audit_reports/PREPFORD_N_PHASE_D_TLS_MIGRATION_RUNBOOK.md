# PREPFORD-N — PHASE D BACKEND HTTPS / TLS MIGRATION RUNBOOK

- **Project:** PrepFord-N
- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Baseline Commit:** `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Phase:** Phase D — Operational Security Hardening & Release Preparation
- **Reported Legacy Backend Endpoint:** `http://108.61.9.189:8008` (HTTP — **NOT approved for production**)
- **Date:** 2026-12-01

> [!CAUTION]
> **Execution Boundary:** This runbook documents the required HTTPS/TLS infrastructure migration and its alignment with PrepFord-N application-side enforcement. **No live DNS records, TLS certificates, reverse proxies, firewalls, or production `.env` values were modified during Phase D.** All infrastructure steps require separate authorization and execution by the Infrastructure Owner.

---

## 1. SEPARATION OF RESPONSIBILITIES

| Category | Scope | Current Status |
| :--- | :--- | :--- |
| **Locally Implementable Application Changes** | Centralized HTTPS URL validation (`src/lib/config/backendTransport.ts`), production HTTP rejection in `getBackendBaseUrl()`, `redirect: "manual"` on sensitive auth proxies, sanitization of `/api/system/backends`, `.env.example` template, and automated regression tests. | **Completed & Verified Locally** (uncommitted) |
| **Infrastructure-Owner Tasks** | Provision DNS A/AAAA record for an approved backend hostname, provision/automate trusted TLS certificate, configure TLS termination (reverse proxy or managed load balancer), restrict direct port `8008` access via firewall, verify health checks over HTTPS. | **Pending Infrastructure Owner** |
| **Production Execution (Separate Authorization Required)** | Update production `SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>`, deploy PrepFord-N release, run post-migration TLS & functional verification. | **NOT Authorized / NOT Executed** |

---

## 2. CURRENT TRANSPORT CONFIGURATION INVENTORY

All references to backend base URLs in the repository were audited:

| Location | Classification | Details |
| :--- | :--- | :--- |
| `.env.local` (git-ignored) | Local development runtime config | `SKEW_LINE_DOTNET_BASE_URL` uses `http` scheme (reported legacy endpoint `http://108.61.9.189:8008`). Never committed. |
| `.env.example` (added in Phase D) | Configuration template | Documents `SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>` as a placeholder only. |
| `src/lib/config/backendTransport.ts` (added in Phase D) | Runtime validation policy | Enforces `https:` in production (`NODE_ENV === "production"`), permits `http:` only for approved loopback hosts (`localhost`, `127.0.0.1`, `::1`) or explicit local dev, rejects embedded credentials and non-HTTP(S) schemes, provides no insecure HTTP fallback. |
| `src/lib/api/api/api.ts` | Runtime BFF URL resolver | `getBackendBaseUrl()` delegates to `validateBackendBaseUrl()`. |
| `src/app/api/system/backends/route.ts` | Operational status route | Hardened in Phase D to return boolean/protocol compliance metadata only; raw URLs/IPs are no longer exposed. |
| `src/lib/config/nclexProgramIdentity.ts` (L6) | Documentation comment | Historical comment referencing the reported legacy endpoint; not executed at runtime. |
| `tests/phase1-foundation.test.ts` & `tests/phase-d-security-hardening.test.ts` | Automated test fixtures | Assert server-only isolation, HTTPS enforcement, and zero TLS certificate-validation bypasses (`rejectUnauthorized: false` / `NODE_TLS_REJECT_UNAUTHORIZED` confirmed absent across `src/`). |

---

## 3. TLS TERMINATION ARCHITECTURE EVALUATION

Because the hosted LexmaCasto `.NET` backend currently listens on a raw IPv4 address (`108.61.9.189:8008`, characteristic of a dedicated VPS/VM host running Kestrel), three TLS termination architectures were evaluated:

| Option | Architecture | Pros | Cons | Fit for Evidence |
| :--- | :--- | :--- | :--- | :--- |
| **Option A (Recommended)** | **Reverse Proxy TLS Termination (Nginx or Caddy on the `.NET` host)** | Minimal disruption to the existing `.NET` Kestrel process; automated Let's Encrypt / ACME certificate issuance & renewal; clean firewalling of port `8008` to `127.0.0.1`; standard `X-Forwarded-*` headers; supports HTTP/2 & TLS 1.2/1.3 cipher hardening. | Requires installing/maintaining reverse proxy on the backend host. | **Best Fit** for single-host VPS (`108.61.9.189:8008`) deployment. |
| **Option B** | **Managed Load Balancer / Cloud Proxy TLS Termination (e.g., AWS ALB, Cloudflare, Vultr LB)** | Offloads TLS and certificate renewal completely; supports multi-node scaling and managed WAF/DDoS protection. | Requires cloud LB provisioning, monthly cost, and strict origin-lock firewalling (or origin TLS) between LB and `108.61.9.189:8008`. | **Strong Alternative** if the backend is already behind a managed cloud VPC/LB. |
| **Option C** | **Native .NET Kestrel HTTPS Hosting** | Zero extra proxy process. | Certificate renewal requires Kestrel reload/PFX conversion; exposes Kestrel directly to internet traffic without proxy-level rate limiting or buffering. | **Not Recommended** unless managed by an existing Windows/IIS or Kestrel certificate pipeline. |

### Recommended Target Topology (Option A)

```text
[Next.js BFF Server (PrepFord-N)]
        │  HTTPS (TLS 1.2 / 1.3, CA-verified certificate)
        │  Headers: x-site-key, x-site-domain, x-site-name, x-casto-line, x-casto-badge
        ▼
[Reverse Proxy (Nginx / Caddy) on 443/tcp]
        │  DNS: <approved-backend-hostname> -> 108.61.9.189
        │  HTTP on 127.0.0.1:8008 (loopback-only; external 8008 blocked by firewall)
        ▼
[Hosted LexmaCasto .NET Backend (Kestrel)]
```

---

## 4. INFRASTRUCTURE-OWNER IMPLEMENTATION CHECKLIST

### 4.1 DNS Requirements
1. Infrastructure Owner selects and approves a dedicated FQDN (e.g., under the organization's managed domain — **do not invent a domain**).
2. Create DNS `A` record pointing `<approved-backend-hostname>` to the backend host IP.
3. Verify DNS propagation before certificate issuance (`dig +short <approved-backend-hostname>`).

### 4.2 Certificate Requirements
1. Provision a publicly trusted X.509 certificate (e.g., Let's Encrypt via Certbot/Caddy, or organizational CA) covering `<approved-backend-hostname>`.
2. Do **not** use self-signed certificates in production; PrepFord-N strictly enforces standard Node.js TLS certificate verification with zero bypasses.
3. Enforce **TLS 1.2 minimum** (TLS 1.3 preferred) and modern AEAD cipher suites.
4. Configure automated renewal (e.g., Certbot systemd timer / Caddy automatic ACME) and monitor expiry with alerts at **30 days** and **14 days**.

### 4.3 Reverse-Proxy Configuration Pattern (Option A — Nginx Reference)

> [!NOTE]
> The snippet below is a reference template for Option A. Replace `<approved-backend-hostname>` and certificate paths with values confirmed by the Infrastructure Owner.

```nginx
server {
    listen 80;
    server_name <approved-backend-hostname>;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name <approved-backend-hostname>;

    ssl_certificate     /etc/letsencrypt/live/<approved-backend-hostname>/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/<approved-backend-hostname>/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers off;

    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location / {
        proxy_pass http://127.0.0.1:8008;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_read_timeout 60s;
    }
}
```

### 4.4 Backend Firewall & Network Restrictions
1. Bind Kestrel to `127.0.0.1:8008` (or block external TCP `8008` via host firewall `ufw`/`iptables`/cloud security group) once HTTPS cutover is verified.
2. Permit inbound TCP `443` (and TCP `80` only if needed for ACME HTTP-01 challenge / HTTPS redirect).
3. Restrict administrative ports (SSH/RDP/DB) to authorized management IPs only.

### 4.5 Health Check Verification
Verify the backend health endpoint over HTTPS before updating PrepFord-N:
```bash
curl --fail --show-error --proto '=https' --tlsv1.2 https://<approved-backend-hostname>/health
# Expected: HTTP 200 "healthy"
```

---

## 5. APPLICATION ENVIRONMENT CUTOVER

Once the Infrastructure Owner confirms the HTTPS endpoint is live and passing health checks:

1. In the PrepFord-N hosting environment (never committed to Git), update:
   ```bash
   SKEW_LINE_DOTNET_BASE_URL=https://<approved-backend-hostname>
   ```
2. Confirm `NODE_ENV=production` is set so `validateBackendBaseUrl()` actively enforces HTTPS.
3. Confirm `SKEW_LINE_ACTIVE_BACKEND=dotnet` and `SKEW_LINE_APP_KEY` remain server-only (never `NEXT_PUBLIC_*`).

---

## 6. TLS VALIDATION, MONITORING & POST-MIGRATION VERIFICATION

1. **Certificate & Chain Verification:**
   - Verify leaf certificate SAN matches `<approved-backend-hostname>`, full intermediate chain is served, and expiry > 30 days (`openssl s_client -connect <approved-backend-hostname>:443 -servername <approved-backend-hostname>`).
2. **Application-Level Verification (Post-Cutover):**
   - `GET /api/system/backends` returns `backends.dotnet.productionCompliant: true`, `isHttps: true`, and zero raw URLs/IPs.
   - `GET /api/nexus/strata/learning/program?fetchtype=absolute` returns strictly NCLEX-RN and NCLEX-PN.
   - `GET /api/nexus/dominion/subscription/item?fetchtype=distinct&parentName=NCLEX_RN` returns 3 RN plans.
   - `GET /api/auth/session` returns `{ logged_in: false }` (HTTP 200) for anonymous requests and authenticated profile for valid sessions.
3. **Monitoring:**
   - Add uptime/TLS-expiry synthetic check on `https://<approved-backend-hostname>/health`.
   - Alert on 5xx spikes, TLS handshake failures, or certificate expiry < 21 days.

---

## 7. ROLLBACK STRATEGY

1. **Before blocking port `8008`:** Keep the legacy listener reachable during the initial validation window so an emergency rollback does not require firewall reconfiguration.
2. **If HTTPS cutover fails during staged rollout:**
   - Do **not** disable TLS verification (`NODE_TLS_REJECT_UNAUTHORIZED=0` is strictly prohibited).
   - Diagnose certificate chain, proxy header forwarding (`x-site-key`, `x-casto-line`, `x-casto-badge`), or upstream timeout issues in the reverse proxy logs.
   - If production traffic must revert temporarily, revert the deployment to the previous approved release artifact while the Infrastructure Owner repairs the TLS proxy; do not bypass HTTPS validation in production code.
3. **After 24–48 hours of clean HTTPS operation:** Close external TCP `8008` at the firewall to eliminate plaintext backend exposure permanently.
