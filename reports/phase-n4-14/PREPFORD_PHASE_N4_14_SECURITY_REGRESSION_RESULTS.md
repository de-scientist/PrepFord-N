# PREPFORD PHASE N.4.14 — SECURITY REGRESSION RESULTS

**Phase:** N.4.14  
**Target:** `http://127.0.0.1:3099` (`npx next start -H 127.0.0.1 -p 3099`)

---

## 1. Seven Core Browser Security Checks (`npm run qa:browser`)

All seven security checks established in Phase N.4.13 were re-executed before and after browser harness remediation without weakening any assertion:

| Check ID | Description | Expected | Observed Result | Status |
|---|---|---|---|---|
| `SEC-HDR-01` | Dashboard security headers enforced | HTTP 200, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` present | `status=200`, `X-Frame-Options=DENY`, `X-Content-Type-Options=nosniff`, `Referrer-Policy=strict-origin-when-cross-origin` | **PASS** |
| `BFF-ISO-01` | Unauthenticated results BFF rejected | HTTP 401 | `HTTP 401` | **PASS** |
| `BFF-ISO-02` | Out-of-scope pathway `ATI_TEAS` rejected | HTTP 403 | `HTTP 403` | **PASS** |
| `BFF-DIY-01` | Unauthenticated DIY launcher rejected | HTTP 401 | `HTTP 401` | **PASS** |
| `BFF-DOC-01` | Unauthenticated protected document GET rejected | HTTP 401 | `HTTP 401` | **PASS** |
| `BFF-MED-01` | Media proxy blocks path traversal | HTTP 400 or 404 | `HTTP 400` | **PASS** |
| `BFF-FC-01` | Unauthenticated flashcards BFF rejected | HTTP 401 | `HTTP 401` | **PASS** |

## 2. Runtime & Error Safety

- `RUNTIME-01`: `pageErrors=0`, `unexpected5xx=0`, `phaseDHttpsGuard500=0` — **PASS**.
- Unauthenticated BFF routes remain fail-closed; no secrets, tokens, or learner data are exposed.
