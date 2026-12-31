# PREPFORD PHASE N.5.1-Y — AUTHENTICATED QA REPORT

**Date:** 2027-01-01  
**Product:** PrepFord (`https://www.prepford.com`)  
**QA Strategy:** Single Free Account (`single_account`)  

---

## 1. Preflight & Automated Browser QA

- `npm run qa:preflight`: **CONFIGURATION READY** (`CHROME_PATH`: `C:\Program Files\Google\Chrome\Application\chrome.exe`, `single_account` interactive mode enabled).
- `npm run qa:matrix` (against local production build): **56/56 PASS** (`0` broken images, `0px` horizontal overflow, `0` legacy brand hits, `0` page errors).
- `npm run qa:browser` (against local production build): **23/23 executed PASS** (`0` failed, `3` unexecuted auth/subscription checks).

---

## 2. Authenticated Live Acceptance Classification

| Check ID | Scope | Classification | Notes |
|---|---|---|---|
| `AUTH-SINGLE-FREE-01` | Single free QA account live session (dashboards, RN/PN pathways, exam/review/tutor modes, flashcards Good rating, learner history, support) | **BLOCKED (Awaiting interactive sign-in)** | Requires user to sign in interactively in browser via `npm run qa:auth -- --interactive-login`. Credentials are never requested in chat or stored in repo. |
| `AUTH-RN-SUB-01` | Subscribed-user live acceptance (NCLEX-RN) | **NOT_VERIFIED** | No subscribed RN test account available; subscription entitlement enforcement verified by automated unit/BFF tests. |
| `AUTH-PN-SUB-01` | Subscribed-user live acceptance (NCLEX-PN) | **NOT_VERIFIED** | No subscribed PN test account available; subscription entitlement enforcement verified by automated unit/BFF tests. |
| `OPT-SUPPORT-DELIVERY` | Message Support live delivery destination | **NOT_VERIFIED** | Receiving destination unavailable / not configured in preflight. |
