# PREPFORD PHASE N.5.1-X — AUTHENTICATED QA REPORT

**Date:** 2026-12-31  
**Product:** PrepFord (`https://www.prepford.com`)  
**Strategy:** Approved single-free-account interactive browser sign-in (`single_account`)  

---

## 1. Pre-Authentication & Automated Production Checks

| Check | Command | Result | Notes |
|---|---|---|---|
| QA Preflight | `npm run qa:preflight` | **CONFIGURATION READY** | `single_account` mode; Chrome detected at `C:\Program Files\Google\Chrome\Application\chrome.exe`. |
| Unit & Branding Suite | `npm test` | **PASS (302/302)** | Includes `tests/phase-n51x-academic-branding.test.ts`; 0 failed, 0 skipped. |
| TypeScript | `npx tsc --noEmit` | **PASS (exit 0)** | 0 errors. |
| ESLint | `npm run lint` | **PASS (exit 0)** | 0 errors/warnings. |
| Production Build | `npm run build` | **PASS (exit 0)** | All static & dynamic routes compiled cleanly. |
| Public Matrix (Live) | `PREPFORD_QA_BASE_URL=https://www.prepford.com npm run qa:matrix` | **55/56 PASS** | 1 cold-cache lazy image decode timeout on `/nclex-pn` Desktop dark (`prepford-study-guide-overview.png`); 0 5xx, 0 page errors, 0 overflow, 0 legacy brand hits. |
| Browser QA (Live) | `PREPFORD_QA_BASE_URL=https://www.prepford.com npm run qa:browser` | **23/23 executed PASS** | `0` failed, `3` skipped (auth/sub); verified security headers, BFF isolation, RN/PN dashboards, Study Hub, Flashcards fail-closed, 5 responsive viewports, 0 page errors. |

---

## 2. Authenticated Live Acceptance Status

- **Single Free Account Live Acceptance:** **BLOCKED — Awaiting interactive browser sign-in**  
  Interactive sign-in requires the user to personally enter credentials in the browser window (`AUTH-SINGLE-FREE-01`). No passwords, tokens, or session cookies were requested or stored.
- **Subscribed-User Live Acceptance (`AUTH-RN-SUB-01`, `AUTH-PN-SUB-01`):** **NOT_VERIFIED**  
  No subscribed test account is available; subscription enforcement remains covered by automated tests and BFF authorization checks.
- **Message Support Live Delivery (`OPT-SUPPORT-DELIVERY`):** **NOT_VERIFIED**  
  Receiving destination is not configured in the QA environment.

### Scenarios Pending Interactive Execution
Once the final synchronized `main` commit is deployed on Vercel, run:
```powershell
$env:PREPFORD_QA_BASE_URL = "https://www.prepford.com"
npm run qa:auth -- --interactive-login
```
This will execute and verify:
1. RN learner journey (dashboard, subjects, exam launch, Exam/Review/Tutor modes, free-access 10-question allowance).
2. PN learner journey & `/web/nclex-pn/vista/exam/generic` authenticated question delivery.
3. Flashcard `Good` rating behaviour.
4. Learner history endpoint.
5. RN/PN pathway isolation (RN learner blocked from PN dashboard/content).
6. Message Support presentation and delivery (where configured).
