# PrepFord Phase N.5.1-S — Security & RN/PN Isolation

**Phase:** N.5.1-S  
**Target:** `https://www.prepford.com` & local automated suite  
**Status:** **PUBLIC PRODUCTION PASS / AUTHENTICATED ISOLATION BLOCKED**

---

## 1. Public Production Security Checks (`npm run qa:browser` on `https://www.prepford.com`)

| Check ID | Result | Observed Output |
|---|---|---|
| `SEC-HDR-01` | **PASS** | `status=200, X-Frame-Options=DENY, X-Content-Type-Options=nosniff, Referrer-Policy=strict-origin-when-cross-origin` |
| `BFF-ISO-01` | **PASS** | `HTTP 401` (unauthenticated results BFF rejected) |
| `BFF-ISO-02` | **PASS** | `HTTP 403` (out-of-scope pathway `ATI_TEAS` rejected) |
| `BFF-DIY-01` | **PASS** | `HTTP 401` (unauthenticated DIY launcher rejected) |
| `BFF-DOC-01` | **PASS** | `HTTP 401` (unauthenticated protected document GET rejected) |
| `BFF-MED-01` | **PASS** | `HTTP 400` (media proxy blocks path traversal) |
| `BFF-FC-01` | **PASS** | `HTTP 401` (unauthenticated flashcards BFF rejected) |
| `RUNTIME-01` | **PASS** | `pageErrors=0, unexpected5xx=0, phaseDHttpsGuard500=0` |

---

## 2. Automated & Authenticated Isolation

- **Automated (`npm test`):** `293/293` passed (including Phase A/B strict pathway scope, Decision A/B secret & `notFound()` enforcement, Login pathway fail-closed, and `COMM-01`/`COMM-02` isolation).
- **Authenticated RN/PN isolation (`qa:auth`):** **BLOCKED** — awaiting provisioning of the 4 independent QA identities and deployment of `23bb413c252f3f47728207c8683182aaff05f1fd`.
