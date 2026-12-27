# PrepFord Phase N.5.1-R — RN/PN Isolation & Security

**Phase:** N.5.1-R  
**Target:** `https://www.prepford.com` & local automated suite  
**Status:** **PUBLIC SECURITY PASS / AUTHENTICATED ISOLATION BLOCKED**

---

## 1. Live Production Security & Unauthenticated BFF Checks (`npm run qa:browser`)

All 7 public security checks executed against `https://www.prepford.com` **PASSED**:

| Check ID | Description | Expected | Observed on Production | Result |
|---|---|---|---|---|
| `SEC-HDR-01` | Dashboard security headers enforced | HTTP 200, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` | `status=200`, `X-Frame-Options=DENY`, `X-Content-Type-Options=nosniff`, `Referrer-Policy=strict-origin-when-cross-origin` | PASS |
| `BFF-ISO-01` | Unauthenticated results BFF rejected | HTTP 401 | HTTP 401 | PASS |
| `BFF-ISO-02` | Out-of-scope pathway `ATI_TEAS` rejected | HTTP 403 | HTTP 403 | PASS |
| `BFF-DIY-01` | Unauthenticated DIY launcher rejected | HTTP 401 | HTTP 401 | PASS |
| `BFF-DOC-01` | Unauthenticated protected document GET rejected | HTTP 401 | HTTP 401 | PASS |
| `BFF-MED-01` | Media proxy blocks path traversal | HTTP 400 | HTTP 400 | PASS |
| `BFF-FC-01` | Unauthenticated flashcards BFF rejected | HTTP 401 | HTTP 401 | PASS |
| `RUNTIME-01` | Zero uncaught page errors & zero unexpected HTTP 5xx | `pageErrors=0`, `unexpected5xx=0`, `phaseDHttpsGuard500=0` | `pageErrors=0`, `unexpected5xx=0`, `phaseDHttpsGuard500=0` | PASS |

---

## 2. Automated Isolation & Security Checks (`npm test`)

- `290/290` tests passed, including:
  - `Phase A` & `Phase B`: Centralized NCLEX Program Identity & BFF strict scope enforcement
  - `Decision A` & `Decision B`: Server-only secrets (`SKEW_LINE_APP_KEY`, `GEMINI_API_KEY`) & 12 out-of-scope route `notFound()` enforcement
  - `Login pathway`: Blocks unauthorized pathway selection and open redirects; fails closed when session cannot be verified
  - `COMM-01` / `COMM-02`: RN and PN isolation

---

## 3. Authenticated Cross-Pathway Isolation

- **Status:** **BLOCKED** — `AUTH-RN-FREE-01`, `AUTH-RN-SUB-01`, `AUTH-PN-FREE-01`, `AUTH-PN-SUB-01` and `npm run qa:auth` could not run because all 8 identity environment variables are missing.
