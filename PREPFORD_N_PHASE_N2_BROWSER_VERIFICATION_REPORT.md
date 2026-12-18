# PREPFORD-N — PHASE N.2 BROWSER VERIFICATION REPORT

**Date:** 2026-12-18  
**Browser Tooling:** Built-in `browser` subagent (`3b7d08fb-09af-42f4-93f9-8076a8b4a00e`)  
**Host-Verified Origins (`BROWSER_HOST_FACTS`):** `http://localhost:3000`, `https://www.prepford.com` (`blocked_origins: none`)  
**Latest Screenshot:** `C:/Users/gitau/.gemini/antigravity/brain/24d7dcf9-b23f-4a71-8b78-1e371184eed0/browser_evidence/3b7d08fb-09af-42f4-93f9-8076a8b4a00e/final_step_32.png`

---

## 1. Executed Browser Scenarios

| # | Scenario | Environment | Pathway | Starting Route | Expected Result | Actual Result & Evidence | Status |
|---|---|---|---|---|---|---|---|
| 1 | Unauthenticated login page | `http://localhost:3000` | Shared | `/auth/login` | Page loads; RN & PN radios selectable; zero Phase K/dev banners | Title `"PrepFord NCLEX | Candidate Sign In"`, RN & PN radios toggled cleanly, zero console errors, no dev banners | **PASS** |
| 2 | Unauthenticated RN dashboard & AI drawer | `http://localhost:3000` | RN | `/dashboards/nclex-rn` | Fail-closed `"Pathway Unavailable"`, no dev banners, AI drawer opens/closes, mobile layout clean | `401` on `/api/users/user?fetchtype=current`, `"Pathway Unavailable"` + `"Candidate Sign In"` rendered, AI drawer opened & closed cleanly, no dev banners (webview container stayed 720px wide on `375x812` viewport call, zero horizontal overflow) | **PASS** |
| 3 | Unauthenticated PN dashboard | `http://localhost:3000` | PN | `/dashboards/nclex-pn` | Fail-closed `"Pathway Unavailable"`, zero dev banners | `401` on `/api/users/user?fetchtype=current`, `"Pathway Unavailable"` rendered, no dev banners | **PASS** |
| 4 | Shared global search | `http://localhost:3000` | Shared | `/pages/seek` | Search page renders cleanly without dev banners | Title `"PrepFord NCLEX | Search Resources"`, `"Advanced Search"` rendered, no dev banners | **PASS** |
| 5 | Production login page | `https://www.prepford.com` | Shared | `/auth/login` | Page loads; RN & PN radios selectable; zero dev banners | Title `"PrepFord NCLEX | Candidate Sign In"`, RN & PN radios toggled cleanly, zero console errors | **PASS** |
| 6 | Production unauthenticated RN/PN dashboards | `https://www.prepford.com` | RN & PN | `/dashboards/nclex-rn`, `/dashboards/nclex-pn` | Fail-closed state and zero Phase K / dev banners | Fail-closed `"Pathway Unavailable"` present, **BUT** live production still renders `"Frontend Development Mode — Simulated Data: Backend integration is paused for Phase K..."` and `"Simulated Readiness"` (deployment drift) | **FAIL** |
| 7 | Production shared global search | `https://www.prepford.com` | Shared | `/pages/seek` | Search page renders cleanly | Title `"PrepFord NCLEX | Search Resources"`, `"Advanced Search"` rendered, no dev banners | **PASS** |
| 8–16 | Authenticated RN/PN login, 18-item sidebar click-through, AI links, subscriptions, nested active states, assessment lifecycle, session restore | Local & Prod | RN & PN | `/auth/login` | Full authenticated walkthrough | Not executed: credentials not requested in chat per Section 2.3 | **BLOCKED** |
