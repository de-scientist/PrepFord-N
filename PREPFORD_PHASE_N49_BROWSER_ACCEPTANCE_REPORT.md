# PREPFORD — PHASE N.4.9 BROWSER ACCEPTANCE REPORT

**Date:** 2026-12-23  
**Target:** Local production build (`http://localhost:3100` via `npm run start -- -p 3100`)  
**Viewports Checked:** `1280x800`, `1024x768`, `390x844`, `360x800`  
**Themes Checked:** Light & Dark (`Change theme` toggle)

## 1. Public & Unauthenticated Route Results
| Route | HTTP | Overflow (4 viewports) | `<main>` / `<h1>` | Branding Leaks | Notes |
|---|---|---|---|---|---|
| `/` | 200 | 0 | 1 / 1 | 0 | Dark mode navbar contrast note (`#142033` bg) |
| `/nclex-rn` | 200 | 0 | 1 / 1 | 0 | `rn-hero-background-video-poster` reported empty `src=""` |
| `/nclex-pn` | 200 | 0 | 1 / 1 | 0 | Clean light & dark contrast; 5 valid images |
| `/study-guide` | 200 | 0 | 1 / 1 | 0 | 7 `<h2>`s, 15 `<h3>`s, 3 valid images |
| `/auth/login` | 200 | 0 | 1 / 1 | 0 | RN/PN radiogroup & `next` return URL preserved |
| `/dashboards/nclex-rn` | 200 | 0 | 1 / 1 | 0 | Renders `"Pathway Unavailable"` prompt + Sign In links with `next` & `pathway=NCLEX_RN`; expected `401` on unauth API checks |
| `/dashboards/nclex-pn` | 200 | 0 | 1 / 1 | 0 | Renders `"Pathway Unavailable"` prompt + Sign In links with `next` & `pathway=NCLEX_PN`; expected `401` on unauth API checks |

## 2. Authenticated Acceptance Status
- **RN Free / RN Subscribed / PN Free / PN Subscribed:** **BLOCKED** (authorized test credentials unavailable in this session).
