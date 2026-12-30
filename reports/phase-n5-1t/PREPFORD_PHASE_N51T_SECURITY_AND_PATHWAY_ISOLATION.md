# PrepFord Phase N.5.1-T — Security and Pathway Isolation

**Objective:** Verify security headers, unauthenticated BFF rejections, path-traversal protection, runtime stability, and RN/PN isolation.

## Starting Baseline
- `next.config.ts` defines `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- `src/middleware.ts` enforces `isExcludedNonNclexPath` and `httpOnly` `x-site-session` cookie.

## Actual Execution & Evidence
Live production `qa:browser` against `https://www.prepford.com` executed all 8 required security checks:
- `SEC-HDR-01`: **PASS** (`status=200`, `X-Frame-Options=DENY`, `X-Content-Type-Options=nosniff`, `Referrer-Policy=strict-origin-when-cross-origin`)
- `BFF-ISO-01`: **PASS** (Unauthenticated results BFF rejected — HTTP `401`)
- `BFF-ISO-02`: **PASS** (Out-of-scope pathway `ATI_TEAS` rejected — HTTP `403`)
- `BFF-DIY-01`: **PASS** (Unauthenticated DIY launcher rejected — HTTP `401`)
- `BFF-DOC-01`: **PASS** (Unauthenticated protected document GET rejected — HTTP `401`)
- `BFF-MED-01`: **PASS** (Media proxy blocks path traversal — HTTP `400`)
- `BFF-FC-01`: **PASS** (Unauthenticated flashcards BFF rejected — HTTP `401`)
- `RUNTIME-01`: **PASS** (`pageErrors=0`, `unexpected5xx=0`, `phaseDHttpsGuard500=0`)
- Local `npm test`: `293/293` PASS (includes `AI-01`, `COMM-01`, `Decision A`, `Decision B`, `SEC-SEO-01`).

## Status
- **PUBLIC PRODUCTION VERIFIED** for all 8 security & runtime checks (`SEC-HDR-01`, `BFF-ISO-01`, `BFF-ISO-02`, `BFF-DIY-01`, `BFF-DOC-01`, `BFF-MED-01`, `BFF-FC-01`, `RUNTIME-01`).
- **BLOCKED / NOT EXECUTED** for authenticated cross-pathway isolation (requires 4 QA identities).

## Remaining Limitations
- Authenticated RN-vs-PN cross-pathway isolation checks remain blocked until `rn_free`, `rn_subscribed`, `pn_free`, and `pn_subscribed` are provisioned.

## Relevant Identifiers
- Approved release SHA: `23bb413c252f3f47728207c8683182aaff05f1fd`

## Responsible Owner
- **Project Administrator** (provision QA identities for authenticated isolation verification).
