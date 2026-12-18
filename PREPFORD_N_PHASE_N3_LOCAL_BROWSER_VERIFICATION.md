# PREPFORD-N — PHASE N.3 LOCAL BROWSER VERIFICATION

**Date:** 2026-12-18  
**Environment:** Local production build (`npm run build` + `npm run start` on `http://localhost:3000`)  
**Browser:** AUIT Webview (`5514c12b-f538-4a98-84bf-95ef1b7344ad`)

---

## 1. Phase N.3 Local Browser Observations

| Route | Action | Expected Behavior | Actual Behavior | Result |
|---|---|---|---|---|
| `/auth/login` | Navigate (`domcontentloaded`) | `200 OK`, login heading & pathway radiogroup | `200 OK`, Title: `PrepFord NCLEX \| Candidate Sign In`, `h1`: `Welcome back`, text: `Sign in to continue your NCLEX-RN or NCLEX-PN preparation. · Checking your clinical session…` | **PARTIAL PASS** (timed out before settled form state) |
| `/pages/seek` | Navigate | Global search renders | AUIT webview timed out (`timed out after 1m0s waiting for AUIT webview to fulfill browser action "script"`) | **BLOCKED (Webview Timeout)** |
| `/dashboards/nclex-rn` | Navigate unauthenticated | Fail closed (`401` / `Pathway Unavailable`), zero Phase K banner | Not reached due to AUIT webview timeout | **BLOCKED (Webview Timeout)** |
| `/dashboards/nclex-pn` | Navigate unauthenticated | Fail closed (`401` / `Pathway Unavailable`), zero Phase K banner | Not reached due to AUIT webview timeout | **BLOCKED (Webview Timeout)** |
| `/dashboards/nclex-rn/vista/profile` | Navigate unauthenticated | Fail closed, no private content | Not reached due to AUIT webview timeout | **BLOCKED (Webview Timeout)** |
| `/dashboards/nclex-pn/vista/assessment/exams/absolute/overview` | Navigate unauthenticated | Fail closed, no private content | Not reached due to AUIT webview timeout | **BLOCKED (Webview Timeout)** |
| PrepFord AI Drawer | Open/close & link safety | Respects unauthenticated state | Not reached due to AUIT webview timeout | **BLOCKED (Webview Timeout)** |

---

## 2. Prior Phase N.2 Reference (Same Uncommitted Codebase)

During Phase N.2 (`PREPFORD_N_PHASE_N2_BROWSER_VERIFICATION_REPORT.md`), against the same uncommitted Phase N.1/N.2 changes on `http://localhost:3000`, unauthenticated `/auth/login`, `/dashboards/nclex-rn`, `/dashboards/nclex-pn`, `/pages/seek`, and AI drawer open/close were verified passing with zero Phase K banners. In Phase N.3, those routes could not be re-verified in the local browser due to the AUIT webview bridge timeout.
