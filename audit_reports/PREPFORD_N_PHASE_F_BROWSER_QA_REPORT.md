# PREPFORD-N — PHASE F BROWSER QA REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Target Server:** Local Next.js production server (`npx next start -H 127.0.0.1 -p 3098`)
- **Browser Automation Tooling:** `playwright-core` (`tests/browser-qa.spec.ts`, npm script `npm run qa:browser`) launching local Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`)
- **Date:** 2026-12-01
- **Execution Command:** `$env:PREPFORD_QA_BASE_URL="http://127.0.0.1:3098"; npm run qa:browser`
- **Exit Code:** `0`
- **Summary:** **Total: 25 | Passed: 23 | Failed: 0 | Unexecuted: 2**

---

## 1. Executed Browser QA Matrix

| Check ID | Journey / Area | Status | Observed Browser Outcome |
|---|---|---|---|
| `SEC-HDR-01` | Security Headers | **PASS** | `GET /dashboards/nclex-rn` returned `HTTP 200`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` |
| `BFF-ISO-01` | Results BFF Auth | **PASS** | Unauthenticated `GET /api/nexus/strata/assessment/result?fetchtype=relative&pathway=NCLEX_RN` returned `HTTP 401` |
| `BFF-ISO-02` | Out-of-Scope Pathway | **PASS** | `GET /api/nexus/strata/assessment/result?fetchtype=relative&pathway=ATI_TEAS` returned `HTTP 403` |
| `BFF-DIY-01` | DIY Launcher Auth | **PASS** | Unauthenticated `POST /api/nexus/strata/assessment/exam/diy` returned `HTTP 401` |
| `BFF-DOC-01` | Protected Document Auth | **PASS** | Unauthenticated `GET /api/nexus/strata/content/document?fetchtype=relative&pathway=NCLEX_PN` returned `HTTP 401` |
| `BFF-MED-01` | Media Proxy Traversal | **PASS** | `GET /api/media/..%2F..%2Fetc%2Fpasswd` rejected with `HTTP 400` |
| `BFF-FC-01` | Flashcards BFF Auth | **PASS** | Unauthenticated `GET /api/learner/flashcards?pathway=NCLEX_RN` returned `HTTP 401` |
| `RN-DASH-01` | NCLEX-RN Dashboard | **PASS** | Verified `[data-pathway="NCLEX_RN"]`, NCLEX-RN badge, `Management of Care` (MOC), `Pharmacological and Parenteral Therapies` (PHA), 6-step NCJMM (`Recognize Cues`), and zero PN leakage |
| `RN-DASH-02` | Honest Unavailable State | **PASS** | Verified `"No Readiness Data Yet"` and `"Not yet assessed"` (strictly distinct from `0%`) |
| `RN-CAT-01` | CAT Pending-Backend Modal | **PASS** | CAT Simulation button opens `CAT Simulation Status` dialog disclosing `Backend Pending` and closes cleanly |
| `RN-WEAK-01` | Weak Areas Modal | **PASS** | Weak Areas button opens `NCLEX-RN Weak Subjects` dialog and closes via accessible label `Close weak subjects dialog` |
| `PN-DASH-01` | NCLEX-PN Dashboard | **PASS** | Verified `[data-pathway="NCLEX_PN"]`, NCLEX-PN badge, `Coordinated Care` (COC), `Pharmacological Therapies` (PHT), 4-step PN cycle (`Focused Data Collection`), and zero RN leakage |
| `PN-PARITY-01` | PN DIY Parity | **PASS** | `DIY Custom Test` launcher button visible and accessible on `/dashboards/nclex-pn` |
| `NCLEX-RN-HUB-01` | RN Study Hub | **PASS** | Curated study guides & clinical key takeaways rendered; Protected Documents tab honestly displays unauthenticated/empty state |
| `NCLEX-PN-HUB-01` | PN Study Hub | **PASS** | Curated study guides & clinical key takeaways rendered; Protected Documents tab honestly displays unauthenticated/empty state |
| `NCLEX-RN-FC-01` | RN SM-2 Flashcards | **PASS** | Rating buttons disabled before reveal; enabled after `Reveal Answer`; clicking `Good` updates `Reviewed: 1` and displays `In-Session SM-2 Mode` & `Session-only until backend persistence is enabled` |
| `NCLEX-PN-FC-01` | PN SM-2 Flashcards | **PASS** | Same SM-2 reveal-before-rate and honest persistence disclosure verified on `/dashboards/nclex-pn/vista/study/flashcards` |
| `RESP-375` | Mobile `375×812` | **PASS** | All 4 routes: `0px` horizontal overflow, valid `<h1>`, single `<main>`, `0` unlabeled buttons |
| `RESP-430` | Large Mobile `430×932` | **PASS** | All 4 routes: `0px` horizontal overflow, valid `<h1>`, single `<main>`, `0` unlabeled buttons |
| `RESP-768` | Tablet `768×1024` | **PASS** | All 4 routes: `0px` horizontal overflow, valid `<h1>`, single `<main>`, `0` unlabeled buttons |
| `RESP-1366` | Desktop `1366×768` | **PASS** | All 4 routes: `0px` horizontal overflow, valid `<h1>`, single `<main>`, `0` unlabeled buttons |
| `RESP-1920` | Wide Desktop `1920×1080` | **PASS** | All 4 routes: `0px` horizontal overflow, valid `<h1>`, single `<main>`, `0` unlabeled buttons |
| `RUNTIME-01` | Runtime Stability | **PASS** | `pageErrors=0`, `unexpected5xx=0`, `phaseDHttpsGuard500=175` (live proof that Phase D blocks plain HTTP backend URLs in `NODE_ENV=production`) |

---

## 2. Unexecuted Authenticated Scenarios (Explicitly Disclosed)

| Check ID | Scenario | Status | Reason |
|---|---|---|---|
| `AUTH-RN-01` | Authenticated live NCLEX-RN learner journey (dashboard live metrics, DIY launch, subscribed/unsubscribed gate, protected PDF/image document viewer) | **UNEXECUTED** | `PREPFORD_QA_RN_EMAIL` / `PREPFORD_QA_RN_PASSWORD` not supplied in environment, and hosted `.NET` backend has not yet completed Phase D HTTPS/TLS migration (`NODE_ENV=production` rejects plain HTTP backend URLs). |
| `AUTH-PN-01` | Authenticated live NCLEX-PN learner journey & live cross-pathway browser check | **UNEXECUTED** | `PREPFORD_QA_PN_EMAIL` / `PREPFORD_QA_PN_PASSWORD` not supplied in environment, and hosted `.NET` backend HTTPS migration is pending. |

---

## 3. Reproducible Evidence Artifact

Machine-readable browser QA output is saved locally at `.tmp-qa/browser-qa-results.json` (zero credentials or secrets recorded).
