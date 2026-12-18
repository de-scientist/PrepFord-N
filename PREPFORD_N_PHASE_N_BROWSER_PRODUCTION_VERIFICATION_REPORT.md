# PREPFORD-N — PHASE N BROWSER & PRODUCTION VERIFICATION REPORT

**Date:** 2026-12-18  
**Production Target:** `https://www.prepford.com` (and QuizNurse `https://www.quiznurse.com`)  
**Local Target:** `http://localhost:3000`

---

## 1. Host-Verified Browser Findings

- **Host-observed origin:** `https://www.prepford.com`
- **`https://www.prepford.com/auth/login` (BROWSER VERIFIED):**
  - Loaded HTTP `200`, title `"PrepFord NCLEX | Candidate Sign In"`.
  - Both `NCLEX-RN` ("Registered Nurse • 6-Step CJMM") and `NCLEX-PN` ("Practical Nurse • 4-Step Care") pathway radio buttons are visible and interactive inside `radiogroup "Nursing pathway selection"` (`NCLEX-RN` checked by default).
  - No light/dark theme toggle button was found on `/auth/login` (theme toggle lives in the workspace header `PrepFordWorkspaceNav`).

---

## 2. Browser Bridge Infrastructure Blockers

- After verifying `/auth/login`, the AUIT webview browser bridge timed out (`timed out after 1m0s waiting for AUIT webview to fulfill browser action "script"`) on subsequent actions, blocking interactive browser checks for:
  - `https://www.prepford.com/pages/seek`
  - `https://www.quiznurse.com/pages/seek`
  - Authenticated RN and PN login transitions, `/dashboards/nclex-rn`, `/dashboards/nclex-pn`, `/vista/profile`, `/vista/assessment/{cat,rat,standalone}`, AI Tutor drawer, and light/dark theme toggling.

---

## 3. Manual Browser Verification Steps for User

1. **RN Login Routing:** Open `https://www.prepford.com/auth/login`, select `NCLEX-RN`, sign in with an authorized RN test account, and confirm direct landing on `/dashboards/nclex-rn` with `NCLEX-RN` sidebar/nav, real backend metrics (no "Simulated Readiness" labels), and zero `Pathway Unavailable` state.
2. **PN Login Routing:** Sign out (confirm redirect to `/auth/login` and session cookies cleared), select `NCLEX-PN`, sign in with an authorized PN test account, and confirm direct landing on `/dashboards/nclex-pn` with `NCLEX-PN` sidebar/nav and zero RN data leakage.
3. **Assessments & F-02:** On `/dashboards/nclex-pn/vista/assessment/cat`, `/rat`, `/standalone`, and `/exams/absolute/overview`, launch an exam, verify answer persistence/error handling, complete the PN lifecycle, and confirm backend result persistence & attempt count update.
4. **Search & Brand Isolation:** Open `/pages/seek` on both `https://www.prepford.com` and `https://www.quiznurse.com`, verify PrepFord (`#0A6265`) vs QuizNurse (`indigo-600`) branding, search results, and mode links.
5. **Theme & Account:** Toggle light/dark mode in the workspace header, open Account dropdown → Account Settings (`#settings`), verify profile tabs, and test AI Tutor in the drawer.
