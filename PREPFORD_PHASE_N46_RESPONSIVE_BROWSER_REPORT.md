# PREPFORD — PHASE N.4.6 RESPONSIVE BROWSER REPORT

**Date:** 2026-12-22
**Origin:** `http://localhost:3097` (production build `next start`)
**Viewports Tested:** `1280x800`, `1024x768`, `390x844`, `360x800`

| Route | Viewports & Overflow | Theme | Landmarks & H1 | Images | Legacy Branding | Mobile Nav | Status |
|---|---|---|---|---|---|---|---|
| `/` | 0 overflows across all 4 | Light & Dark PASS | 1 `<main>`, 1 `<h1>` | 7 visible valid | 0 matches | Menu opens/closes cleanly | **Browser verified (PASS)** |
| `/nclex-rn` | 0 overflows across all 4 | Light & Dark PASS | 1 `<main>`, 1 `<h1>` | 3 visible valid | 0 matches | Menu opens/closes cleanly | **Browser verified (PASS)** (backend 500s on live catalogue) |
| `/nclex-pn` | 0 overflows across all 4 | Tested on `/` & `/nclex-rn` | 1 `<main>`, 1 `<h1>` | 5 valid; `pn-hero-background-video-poster` had `src=""` | 0 matches | Menu opens/closes cleanly | **Browser verified (WARN)** |
| `/auth/login?pathway=NCLEX_RN` | 0 overflows across all 4 | N/A | 1 `<main>`, 1 `<h1>` | 1 visible valid | 0 matches | Compact auth header | **Browser verified (PASS)** |
| `/auth/login?pathway=NCLEX_PN` | 0 overflows across all 4 | N/A | 1 `<main>`, 1 `<h1>` | 1 visible valid | 0 matches | Compact auth header | **Browser verified (PASS)** (`NCLEX-PN` radio preselected) |
| `/pages/study-guide` | 0 overflows on 404 | N/A | 1 `<main>`, 1 `<h1>` | 1 visible valid | 0 matches | N/A | **Browser verified (404 — canonical route is `/study-guide`)** |

## Status Classification
- **Browser verified (public & auth entry routes):** Completed at all 4 viewports.
- **Authenticated verified (dashboards & live exams):** **Blocked** (authorized accounts unavailable).
