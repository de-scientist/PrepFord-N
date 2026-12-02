# PREPFORD-N — PHASE K: AUTHENTICATION INTEGRATION REPORT

- **Repository:** `C:\Users\gitau\Documents\PrepFord-N`
- **Canonical Backend:** `https://explicitbackend.com`
- **Implementation Date (UTC):** `2026-12-02`

---

## 1. API Route Resolution (`/api/auth/*` -> `/api/castoline/auth/*`)

- **Browser -> Next.js BFF:** Frontend calls `/api/auth/login`, `/api/auth/register`, `/api/auth/session`, `/api/auth/logout` via `apiFetch()` (`src/lib/api/api/api.ts`). Direct browser-to-backend requests remain prohibited.
- **Next.js BFF -> Hosted ASP.NET Core:** Live non-destructive HTTPS probes confirmed that `https://explicitbackend.com` mounts `/api/castoline/auth/login` (`OPTIONS -> 405`), `/api/castoline/auth/register` (`OPTIONS -> 405`), and `/api/castoline/auth/system/user` (`GET -> 302` restoration redirect when unauthenticated), whereas `/api/v1/auth/*` is not mounted (`302` unknown-route redirect).
- **Result:** All auth BFF routes remain aligned to the verified live ASP.NET Core controller routes, enforcing `redirect: "manual"`, server-side tenant headers (`getSiteHeaders()`), and fail-closed session handling.

---

## 2. Full-Page Two-Column Authentication Experience

| Requirement | Implementation | Files |
|---|---|---|
| **No ordinary header or footer on Sign-In / Sign-Up** | Added `WebChromeShell` client wrapper in `(web)/layout.tsx` that suppresses `<Navbar />`, `<Footer />`, and `<ScrollToTopButton />` on `/auth/login` and `/auth/register` while preserving them on all other public pages. | `src/app/(web)/WebChromeShell.tsx`, `src/app/(web)/layout.tsx` |
| **Two-column layout with interactive animated left panel** | Built `AuthSplitLayout` featuring PrepFord `/logo.png` lockup, interactive NCLEX-RN / NCLEX-PN clinical spotlight tabs, live animated SVG ECG/sinus rhythm pulse waveform, concise clinical messaging, and intentional responsive mobile brand header. | `src/components/auth/AuthSplitLayout.tsx` |
| **ECG / sinus heartbeat skeleton loading** | Added shadcn/ui-compatible `Skeleton` and `EcgHeartbeatSkeleton` components used during session checks and credential submission. | `src/components/ui/ecg-skeleton.tsx` |
| **Full-name, email, password validation** | Added shared `src/lib/auth/authValidation.ts`: 2-word meaningful full-name check, specific email error messages with zero hardcoded domain restrictions, 6-char backend-aligned password check, confirm-password match, and inline accessible error banners (`role="alert"` / `aria-invalid` / `aria-describedby`, zero `window.alert()`). | `src/lib/auth/authValidation.ts`, `src/app/(web)/auth/login/page.tsx`, `src/app/(web)/auth/register/page.tsx` |
| **Post-login return navigation** | Added `resolveSafeReturnPath()` supporting `?next=`, `?returnUrl=`, and `?redirect=` while blocking open redirects (`//`, external origins, auth loops). | `src/lib/auth/authValidation.ts`, `src/app/(web)/auth/login/page.tsx` |
| **No false success states** | Login verifies `casto_line`/`casto_badge` or `redirect_url` before displaying success; rejected backend calls always surface normalized human-readable errors without stack traces. | `src/app/(web)/auth/login/page.tsx`, `src/lib/api/api/api.ts` |
| **Credential logging hygiene & AuthContext** | Removed raw payload `console.log` from `registerService.ts`; upgraded `AuthProvider` (`src/lib/auth-context.tsx`) to derive real pathway/role from `useCurrentSystemUser()` and implement real `logout()` and `refreshSession()`. | `src/lib/services/auth/registerService.ts`, `src/lib/auth-context.tsx` |

---

## 3. Defects Fixed During Milestone 2

1. Removed browser console credential logging in `src/lib/services/auth/registerService.ts`.
2. Fixed broken `required={showPinFields}` on password inputs in `/auth/register`.
3. Fixed broken `/pages/terms` link in `/auth/register` -> `/pages/terms-of-service` + `/pages/privacy-policy`.
4. Fixed broken `/dashboards` redirect for already-authenticated users -> explicit `/dashboards/nclex-rn`, `/dashboards/nclex-pn`, and `/pages/entrance` links.
5. Replaced `window.alert()` validation calls with accessible inline field errors.
