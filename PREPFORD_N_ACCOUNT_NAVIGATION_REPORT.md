# PREPFORD-N — ACCOUNT NAVIGATION REPORT

**Date:** 2026-12-17  
**Phase:** Phase Four — Account Avatar, Navigation and Account Menu  

---

## 1. Reusable Account Identity Component

Created `src/components/account/AccountIdentityMenu.tsx`:
- **Avatar Priority:**
  1. Profile image (`avatarUrl`) with `onError` fallback so broken images never render broken placeholders.
  2. Initials derived via `deriveAccountInitials(fullName, email)` (first + last initial, or first 2 characters).
  3. Neutral `UserIcon` fallback when no name or email is available.
- **Brand Configurability:**
  - Defaults to PrepFord palette (`#0A6265`, `#F1F6F4`, `#193B42`).
  - Exports `QUIZNURSE_ACCOUNT_THEME` so the same component can be styled for QuizNurse without duplicating menu logic.
- **Accessibility & Responsiveness:**
  - `aria-haspopup="menu"`, `aria-expanded`, `role="menu"`, `role="menuitem"`.
  - Closes on outside `mousedown`/`touchstart` and `Escape` (returning focus to trigger).
  - Supports `ArrowDown`, `ArrowUp`, `Home`, and `End` keyboard navigation.
  - `max-w-[calc(100vw-1rem)]` and `right-0` prevent viewport clipping on mobile.

---

## 2. Workspace Navigation Integration

Updated `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx`:
- Resolves authenticated learner identity from `getFrontendDataService().getActiveUser()` in dev/simulated mode and `GET /api/auth/session` in live production mode.
- Connects verified account destinations:
  - **My Profile:** `${base}/vista/profile`
  - **Account Settings:** `${base}/vista/profile#settings`
  - **Change / Reset Password:** `/auth/recovery/password`
  - **Subscription & Billing:** `${base}/vista/subscriptions/packages`
  - **Help & Support:** `${base}/vista/support`
  - **Sign Out:** `handleSignOut` using `dynamicLogoutService` (live) / `svc.signOut()` (simulated).

---

## 3. Verification

- Verified via `tests/account-navigation.test.ts`.
