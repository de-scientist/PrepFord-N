# PREPFORD-N — PHASE D SESSION SECURITY & INCIDENT-RESPONSE RUNBOOK

- **Project:** PrepFord-N
- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Baseline Commit:** `345431e4d69bee9d1cd06da3bfc0e96b08d25919`
- **Phase:** Phase D — Operational Security Hardening & Release Preparation
- **Date:** 2026-12-01

> [!CAUTION]
> **Execution Boundary:** This runbook documents the verified PrepFord-N session architecture, security posture, and incident-response procedures. **No active sessions were revoked, no tokens/keys were rotated, and no candidate passwords/PINs were reset during Phase D.**

---

## 1. VERIFIED SESSION LIFECYCLE ARCHITECTURE

Direct code inspection established the exact end-to-end session mechanism used by PrepFord-N:

1. **Login / One Tap (`POST /api/auth/login`, `POST /api/auth/social/onetap`):**
   - Browser submits credentials (+ client fingerprint & IP) to Next.js BFF.
   - BFF attaches server-only tenant headers (`x-site-key`, `x-site-domain`, `x-site-name`) via `getSiteHeaders()` and forwards to hosted `.NET` backend (`/api/castoline/auth/login` or `/api/castoline/auth/social/onetap`) with `redirect: "manual"` (hardened in Phase D).
   - Backend returns `{ user: { castoBadge, castoLine }, ...rest }`. BFF maps these to `{ casto_badge, casto_line, ...rest }`.
2. **Browser Storage (`src/lib/utils/sessions/generateSystemUserSessionCookies.ts`):**
   - `writeAuthSessionCookies(badge, line)` clears prior auth cookies (`clearAuthSessionCookies()`) before writing fresh values — preventing stale multi-session accumulation.
   - Cookies written via `document.cookie`:
     - `skew_blanc_session_badge`: active session badge identifier.
     - `skew_blanc_session_line`: JSON map `{ [badge]: token }`.
     - Attributes: `path=/`, `expires=+1 day (COOKIE_DAYS = 1)`, `SameSite=Strict`, and `Secure` when `NODE_ENV === "production"`.
   - **Architectural Note:** Because `renderSystemSessionHeaders()` reads these cookies in browser JavaScript (`document.cookie`) and attaches them as custom headers `x-casto-line` and `x-casto-badge` on `apiFetch()` calls, they are **NOT `HttpOnly`**.
   - Auxiliary middleware tracking cookie `x-site-session` (`src/middleware.ts`) IS `HttpOnly`, `SameSite=Lax`, `Path=/`, and now `Secure` in production (hardened in Phase D).
3. **Session Restoration & Validation (`GET /api/auth/session`):**
   - Client calls `session.check()` -> `GET /api/auth/session` with `x-casto-line` and `x-casto-badge` headers.
   - BFF forwards headers to `GET /api/castoline/auth/system/user` with `redirect: "manual"`.
   - 3xx redirects, 401, 403, empty bodies, and HTML responses fail closed to `{ logged_in: false }` (HTTP 200) without crashing.
   - Upstream 5xx backend outages preserve the 5xx status code and error payload, preventing outages from being mistaken for clean unauthenticated state.
4. **Protected Access & Entitlements:**
   - Live examinations (`/api/castoline/strata/assessment/exams/list/live`) enforce backend authentication (HTTP 401 without valid session) and active RN/PN subscription entitlement.
   - Catalogue mutations (`POST`/`PUT`/`DELETE` across 15 BFF routes) enforce `verifyCatalogueMutationAuthorization()`, which verifies session headers and admin roles against `/api/castoline/auth/system/user` and fails closed with HTTP 401/403 (never trusting client-supplied role fields).
   - Learner checkout (`POST /api/nexus/dominion/subscription/package`) requires an active learner session (`x-casto-line`); `PUT`/`DELETE` require admin privileges.
5. **Logout (`POST /api/auth/logout` via `dynamicLogoutService`):**
   - Invokes hosted `.NET` backend session destruction endpoints:
     - `fetchType: "distinct"` -> `POST /api/castoline/auth/logout/sessions/distinct` (current session)
     - `fetchType: "relative"` -> `POST /api/castoline/auth/logout/sessions/relative` (all sessions for the account)
   - `finally` block always clears browser cookies (`clearSystemUserSessionCookies()`), hardened in Phase D to include `Secure;` in production.

---

## 2. SECURITY ASSESSMENT & ARCHITECTURAL LIMITATIONS

### 2.1 Cookie & Token Exposure Risk (`HttpOnly` Limitation)
- **Current State:** `skew_blanc_session_line` and `skew_blanc_session_badge` are readable by client-side JavaScript (`document.cookie`). Any XSS vulnerability in the frontend could read the active `x-casto-line` token.
- **Mitigating Controls Currently Active:**
  - `SameSite=Strict` prevents cross-site cookie transmission.
  - `Secure` enforced in production prevents plaintext transmission over HTTP between browser and Next.js.
  - 24-hour client cookie lifetime (`COOKIE_DAYS = 1`).
  - `X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'` added in Phase D for `/web/:path*` and `/dashboards/:path*`.
- **Recommended Future Migration Path (Separate Architectural Phase):**
  - Move `skew_blanc_session_line` and `skew_blanc_session_badge` to **server-set `HttpOnly; Secure; SameSite=Lax` cookies** issued directly by `POST /api/auth/login` and `POST /api/auth/social/onetap` via `NextResponse.cookies.set(...)`.
  - Have Next.js BFF routes read session tokens from `req.cookies` server-side and inject `x-casto-line`/`x-casto-badge` when calling the `.NET` backend, eliminating JavaScript token access completely without changing the `.NET` backend contract.
  - Do **not** switch blindly without updating all frontend session consumers (`renderSystemSessionHeaders`, `loginService`, `logoutService`, `useCurrentSystemUser`) together.

### 2.2 CSRF Assessment
- Authenticated BFF mutations rely on custom request headers (`x-casto-line`, `x-casto-badge`) populated from JavaScript-readable `SameSite=Strict` cookies, plus JSON `Content-Type: application/json`.
- Standard cross-site HTML form submissions (`application/x-www-form-urlencoded`) cannot attach custom `x-casto-line`/`x-casto-badge` headers, and browsers enforce CORS preflight for cross-origin JSON requests with custom headers.
- **Assessment:** Low CSRF exposure under the current custom-header model. If migrated to `HttpOnly` cookies in a future phase, explicit CSRF protection (`Origin`/`Referer` verification or synchronizer tokens) must be introduced concurrently.

### 2.3 Backend Revocation & Expiration Dependencies
- **Confirmed Backend Logout Endpoints:**
  - Single-session invalidation: `POST /api/castoline/auth/logout/sessions/distinct`
  - Account-wide session invalidation: `POST /api/castoline/auth/logout/sessions/relative`
- **Backend Dependency / Unknowns:**
  - Server-side session TTL, sliding expiration rules, and whether an administrative bulk-revocation endpoint exists in the `.NET` backend are not visible in this frontend repository and must be confirmed by the Backend Engineering Owner.
  - Deleting browser cookies (`clearSystemUserSessionCookies()`) does **not** by itself invalidate a stolen `x-casto-line` token on the `.NET` backend.

---

## 3. DISTINCT SESSION INCIDENT-RESPONSE OPERATIONS

These four operations have fundamentally different blast radii and are **not interchangeable**:

| Operation | Scope & Effect | Mechanism | When to Use |
| :--- | :--- | :--- | :--- |
| **1. Browser-Side Logout** | Clears `skew_blanc_session_line` and `skew_blanc_session_badge` in one browser only. Does **NOT** revoke token on server if already exfiltrated. | `clearSystemUserSessionCookies()` | Routine client cleanup only; never sufficient for a suspected token compromise. |
| **2. Individual Session Invalidation** | Revokes a single active session token on the `.NET` backend. | `POST /api/castoline/auth/logout/sessions/distinct` (or backend DB delete of single session record) | Single-device logout or isolated single-session compromise. |
| **3. Account-Wide Session Revocation** | Revokes **all** active sessions for a specific candidate/admin account across all devices. | `POST /api/castoline/auth/logout/sessions/relative` (or backend DB revocation by `userId`) | Suspected account takeover, password/PIN reset, or confirmed exposure of a specific user's token in logs. |
| **4. Global Signing-Key / Token-Secret Rotation** | Invalidates **every** active session platform-wide across all candidates and administrators. | Rotate token signing secret / truncate active session table in `.NET` backend (Backend Owner operation) | Confirmed widespread token exposure (e.g., compromised production log sink or signing-key leak). |

---

## 4. INCIDENT-RESPONSE EXECUTION PROCEDURE (REQUIRES SEPARATE AUTHORIZATION)

### 4.1 Targeted Account Compromise
1. Obtain written approval from Security Lead + Backend Engineering Owner.
2. Backend Owner revokes all sessions for the affected `userId` in the `.NET` identity store.
3. Require password/PIN reset for the affected account.
4. Verify old `x-casto-line` token returns `401` / `302` from `/api/castoline/auth/system/user` (and `{ logged_in: false }` from `/api/auth/session`).

### 4.2 Mass Session Revocation (Historical Log Exposure Mitigation)
1. Confirm Phase C + Phase D sanitized logging is deployed to production first.
2. Schedule a low-traffic window (avoiding active timed 200-minute NCLEX exam attempts where possible) and prepare candidate notice explaining re-login is required.
3. Obtain written approval from Security Lead + Backend Engineering Owner + Product/Operations Owner.
4. Backend Owner invalidates sessions issued prior to the sanitized deployment timestamp in the `.NET` identity store (or rotates the signing key if stateless tokens are used).
5. **Post-Revocation Verification:**
   - Confirm a pre-revocation test token fails closed (`{ logged_in: false }` on `/api/auth/session`, HTTP 401 on live exam endpoint).
   - Confirm a fresh login establishes a working session, restores cleanly, and respects RN/PN entitlement boundaries.
   - Confirm zero session tokens appear in server logs.

### 4.3 Rollback Considerations
- Session revocation is intentionally **non-reversible** (revoked tokens must never be re-activated).
- If an unexpected authentication outage occurs after a global signing-key rotation, verify key synchronization across all `.NET` backend instances and confirm candidates can cleanly sign in again.

---

## 5. ADMINISTRATIVE AUTHORIZATION REQUIREMENTS

| Action | Required Approver(s) | Current Status |
| :--- | :--- | :--- |
| Individual / account-wide server-side session revocation | Security Lead + Backend Engineering Owner | **Not Authorized / Not Executed** |
| Global session revocation or signing-key rotation | Security Lead + Backend Owner + Operations Lead | **Not Authorized / Not Executed** |
| Candidate password / PIN reset campaign | Security Lead + Product Owner + Operations Lead | **Not Authorized / Not Executed** |
| Candidate incident communication | Legal / Compliance + Security Lead + Executive Sponsor | **Not Authorized / Not Executed** |
