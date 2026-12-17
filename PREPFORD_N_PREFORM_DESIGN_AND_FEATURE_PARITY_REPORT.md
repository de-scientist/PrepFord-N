# PrepFord-N — PREform Design System, Navbar Integration & Feature Parity Report

**Date:** 2026-12-11  
**Target Repository:** `C:\Users\gitau\Documents\PrepFord-N` (`main` @ `4b6f67d`)  
**Reference Repository:** `C:\Users\gitau\Documents\PREform` (`feature/dotnet-backend-migration` @ `c84bb73`)

---

## 1. Executive Summary

This initiative integrated the **PREform** design language, public navbar architecture, dropdown interactions, mobile navigation, icon system, Light/Dark/System theme behavior, and missing public-facing learning routes into **PrepFord-N** while preserving all existing PrepFord-N Next.js architecture, Castoline/Strata BFF routes, authentication/session management, subscription/checkout integrations, RN/PN pathway boundaries, and uncommitted Phase L.2/L.2.1 assessment integrity work.

All 130 automated tests (`npm test`), ESLint (`npm run lint`), TypeScript (`npx tsc --noEmit`), and the production Next.js build (`npm run build`, 481 routes) pass without errors or warnings, and Playwright browser verification confirmed desktop dropdowns, `Escape` key handling, mobile drawer responsiveness, `All Nursing Courses` exclusion, Light/Dark/System theme switching and persistence, and all transferred public routes.

---

## 2. Repository Baseline

- **PrepFord-N (`C:\Users\gitau\Documents\PrepFord-N`)**:
  - Branch: `main`
  - HEAD: `4b6f67d fix: remediate Phase L.1 frontend release blockers`
  - Remotes: `origin` (`https://github.com/de-scientist/PrepFord-N.git`), `upstream` (`https://github.com/rhenisstate-stack/PrepFord.git`)
  - Uncommitted Phase L.2 / L.2.1 work preserved untouched: assessment BFF routes (`assessment/route.ts`, `exam/route.ts`, `exam/upserts/route.ts`, `question/route.ts`, `section/route.ts`), `CatWorkspace.tsx`, `FrontendExamRunner.tsx`, `RatWorkspace.tsx`, `StandAloneWorkspace.tsx`, `liveGuardProvider.ts`, `assessmentIntegrity.ts`, and Phase L.2 test/report files.
- **PREform (`C:\Users\gitau\Documents\PREform`)**:
  - Branch: `feature/dotnet-backend-migration`
  - HEAD: `c84bb73 docs(phase16): verify config/TLS gate and retain conditional acceptance pending WEBSITE_12 credentials`
  - Clean working tree; unmodified throughout this initiative.

---

## 3. PREform Source Architecture

PREform (`apps/web/src/`) uses:
- `PublicHeader` (`components/layout/public-header.tsx`) with `@radix-ui/react-navigation-menu`, stacked `Prep` / `Ford` serif wordmark, 4 top-level desktop groups (`Nursing`, `Study Guide`, `Products & Pricing`, `More`), `ThemeSwitcher` (`next-themes` Light/Dark/System), `CartButton`, `NotificationPanel`, `ProfileMenu`, and `mobile-navigation-drawer`.
- `PublicFooter` (`components/layout/public-footer.tsx`) using semantic `bg-card text-card-foreground` tokens.
- `lucide-react` icons across navigation, dropdowns, and cards.
- Public routes including `/study-guide`, `/study-guide/[category]`, `/study-guide/[category]/[subject]`, `/features`, `/educators`, `/courses`, `/subscriptions`, `/testimonials`, `/blog`, `/faq`, `/about`, `/contact`.

---

## 4. PrepFord-N Target Architecture

PrepFord-N (`src/`) retains its authoritative Next.js 15 App Router structure, `(web)` public shell (`WebChromeShell.tsx`), Castoline/Strata BFF routes, `useCurrentSystemUser`, `getFrontendDataService()`, `PanelThemeContext`, `ExamThemeContext`, and `/dashboards/nclex-rn` + `/dashboards/nclex-pn` learner workspaces.

---

## 5. Feature Parity Matrix

See [`PREPFORD_N_PREFORM_FEATURE_PARITY_MATRIX.md`](./PREPFORD_N_PREFORM_FEATURE_PARITY_MATRIX.md) for the complete item-by-item classification (`PRESENT`, `PARTIAL`, `MISSING`, `INCOMPATIBLE`, `NOT APPLICABLE`).

---

## 6. Navbar Implementation Comparison

- **Before**: Custom navbar in `src/app/(web)/includes/navbar/index.tsx` with hardcoded `bg-white dark:bg-slate-900`, `NCLEX Pathways` dropdown, plain links for `Study Guide & Notes` and `Products & Pricing`, compact `More` dropdown without descriptions, and basic `Dashboard` + `LogOut` links when signed in.
- **After**: Matches PREform's `PublicHeader` layout, sticky `bg-card border-b border-border/60 shadow-xs`, stacked `Prep` (`text-teal`) / `Ford` (`text-foreground`) serif wordmark, 4 desktop groups (`Nursing`, `Study Guide`, `Products & Pricing`, `More`) with descriptions and `RN Pathway`/`PN Pathway` badges, semantic `bg-popover/98` dropdowns, `ProfileMenu` dropdown when signed in (with `Dashboard`, `My Profile`, `My Courses`, `My Subscriptions`, `Sign out`), `Sign in` + `Create account` when signed out, and preserved `SeekModal` search trigger.
- **Exclusion**: `All Nursing Courses` is completely excluded from desktop, mobile, and dropdown menus, and `/pages/entrance` is excluded from navbar references.

---

## 7. Dropdown Behavior Comparison

- Supports hover (`onMouseEnter` / `onMouseLeave` with 140ms close delay), click toggle, `aria-expanded`, `aria-haspopup="true"`, outside `mousedown` dismissal, and `Escape` dismissal.
- Every destination maps to a valid PrepFord-N route or clean rewrite (`/nclex-rn`, `/nclex-pn`, `/study-guide`, `/study-guide/[category]`, `/subscriptions`, `/courses`, `/features`, `/testimonials`, `/blog`, `/faq`, `/about`, `/contact`). Zero `href="#"` placeholders.

---

## 8. Mobile Navigation Comparison

- Preserves `id="mobile-navigation-menu"` and `aria-controls="mobile-navigation-menu"` while adding `data-testid="mobile-navigation-drawer"` and PREform's `Nursing Exam Prep` cards (`NCLEX-RN`, `NCLEX-PN`), 9 public links, `Escape` close with focus restoration to `mobileMenuButtonRef`, and auth-aware quick grid (`Dashboard`, `My Profile`, `My Courses`, `Subscriptions`, `Sign out`) or `Sign in` + `Create account`.

---

## 9. Icon Mapping

All navbar, dropdown, theme switcher, and transferred feature pages use `lucide-react` (`^0.525.0`):
- **Nursing**: `GraduationCap`, `Stethoscope`
- **Study Guide**: `Library`, `HeartPulse`, `FileCheck`, `UserRound`, `Brain`, `BookOpen`, `ShieldCheck`, `Pill`, `Baby`, `Smile`, `Layers`
- **Products & Pricing**: `CreditCard`, `BookOpen`, `ClipboardCheck`, `ChartNoAxesCombined`
- **More**: `Layers`, `MessageCircle`, `Newspaper`, `BookOpen`, `HelpCircle`, `Info`, `Mail`
- **Controls & Auth**: `Sun`, `Moon`, `Monitor`, `Check`, `Search`, `LogIn`, `UserRoundPlus`, `LayoutDashboard`, `LogOut`, `Menu`, `X`, `ChevronDown`

---

## 10. Theme Architecture Comparison

- **PREform**: `next-themes` + `ThemeSwitcher` 3-way dropdown (`Light`, `Dark`, `System`).
- **PrepFord-N**: Enhanced `PanelThemeContext` (`src/lib/contexts/panel/layout/theme/PanelThemeContext.tsx`) to expose `resolvedTheme`, listen to `window.matchMedia("(prefers-color-scheme: dark)")` changes in `system` mode, and sync `document.documentElement.style.colorScheme`. Updated `src/app/layout.tsx` pre-hydration `<script>` to resolve `g==='system'` against OS preference without FOUC.
- **ExamThemeContext**: Preserved untouched for live exam workspaces.

---

## 11. Light / Dark / System Verification

- Upgraded `src/components/common/ThemeToggleButton.tsx` (also exported as `ThemeSwitcher`) to a 3-way Light / Dark / System menu with `Escape` and outside-click dismissal, while preserving `data-testid="theme-toggle-button"` and `toggleTheme("global")` backward compatibility.
- Added `ThemeToggleButton` to `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx` so learner dashboards (`/dashboards/nclex-rn`, `/dashboards/nclex-pn`) also support Light/Dark/System switching.
- Verified in headless Chromium via Playwright: Light default, Dark persistence across reload, and live System mode switching when OS `prefers-color-scheme` changes between `light` and `dark`.

---

## 12. Features Transferred

- **Public Study Guide (`/study-guide`, `/study-guide/[category]`, `/study-guide/[category]/[subject]`)**: 7-domain clinical nursing study guide powered by PrepFord-N's `STUDY_GUIDE_CATEGORIES`, with search, difficulty/domain filters, category overviews, printable subject notes, and next/previous topic navigation.
- **Platform Features (`/features`)**: Showcases NGN unfolding EHR case studies, option-by-option pathophysiologic rationales, adaptive CAT/RAT/Client Needs analytics, Exam/Tutor modes, SM-2 flashcards, and server-scored integrity.
- **For Educators (`/educators`)**: Institutional and educator overview linking to `/contact`.
- **Clean URL Rewrites (`next.config.ts`)**: Added `/blog`, `/blog/:path*`, `/privacy-policy`, and `/terms-and-conditions` rewrites; removed the `/study-guide` rewrite to `/pages/notes`.
- **Theme-Aware Footer (`src/app/(web)/includes/footer/index.tsx`)**: Migrated from hardcoded `bg-slate-900` to `bg-card text-card-foreground` semantic tokens while preserving the `Annex` modal.

---

## 13. Features Already Present and Preserved

- Homepage 6-section PREform parity (`HeroSection`, `ExamPathwayCards`, `QuestionLearningShowcase`, `StudyGuidePreview`, `TestimonialsPreview`, `FinalCTA`).
- `/nclex-rn`, `/nclex-pn`, `/pages/exams/nclex-rn`, `/pages/exams/nclex-pn` interactive pathways.
- Learner dashboards (`/dashboards/nclex-rn`, `/dashboards/nclex-pn`), CAT/RAT/StandAlone assessment workspaces, SM-2 flashcards, and Phase L.2/L.2.1 security & integrity guards.

---

## 14. Features Not Yet Transferred

- **Public `/cart` page & `CartButton` context**: In PrepFord-N, `/cart` currently rewrites to `/pages/subscriptions` and checkout is handled via PrepFord-N's subscription/package flow rather than a standalone client cart context.
- **Public navbar `NotificationPanel` for signed-in visitors**: Currently notifications are surfaced inside `PrepFordWorkspaceNav` in the learner dashboard (`getFrontendDataService().listNotifications()`).

---

## 15. API and Backend Integration Dependencies

Zero PREform backend dependencies (no local PostgreSQL, no .NET API, no HMAC auth) were imported. All transferred UI features use PrepFord-N's existing `useCurrentSystemUser`, `getFrontendDataService()`, `STUDY_GUIDE_CATEGORIES`, and static/BFF routes.

---

## 16. Files Changed

- `src/app/(web)/includes/navbar/index.tsx` (rewritten to PREform `PublicHeader` parity)
- `src/app/(web)/includes/footer/index.tsx` (theme-aware semantic tokens + clean links)
- `src/components/common/ThemeToggleButton.tsx` (3-way Light/Dark/System switcher)
- `src/lib/contexts/panel/layout/theme/PanelThemeContext.tsx` (`resolvedTheme` + `matchMedia` listener)
- `src/app/layout.tsx` (pre-hydration `system` theme script)
- `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx` (added `ThemeToggleButton`)
- `next.config.ts` (clean rewrites for `/blog`, `/privacy-policy`, `/terms-and-conditions`; removed `/study-guide` rewrite)
- `src/app/(web)/study-guide/page.tsx` & `page-client.tsx` (new)
- `src/app/(web)/study-guide/[category]/page.tsx` & `page-client.tsx` (new)
- `src/app/(web)/study-guide/[category]/[subject]/page.tsx` & `page-client.tsx` (new)
- `src/app/(web)/features/page.tsx` & `page-client.tsx` (new)
- `src/app/(web)/educators/page.tsx` (new)
- `tests/preform-navbar-theme-parity.test.ts` (new)
- `PREPFORD_N_PREFORM_FEATURE_PARITY_MATRIX.md` (new)
- `PREPFORD_N_PREFORM_DESIGN_AND_FEATURE_PARITY_REPORT.md` (new)

---

## 17. Tests and Browser Validation

- `npm test`: **130 passed, 0 failed** (`tests/*.test.ts`, including `preform-parity.test.ts`, `preform-navbar-theme-parity.test.ts`, `backend-and-theme-parity.test.ts`, `phase-k1-validation.test.ts`, `phase-l1-release-remediation.test.ts`, `phase-l2-assessment-integrity.test.ts`, `phase-l2-1-security-verification.test.ts`).
- `npm run lint`: **0 errors, 0 warnings**.
- `npx tsc --noEmit`: **0 errors**.
- `npm run build`: **Succeeded** (481 pages generated).
- **Playwright Browser Verification** (`http://127.0.0.1:3099` against production `next start`):
  - Desktop (`1366x768`): `Nursing`, `Study Guide`, `Products & Pricing`, and `More` dropdowns open, exclude `All Nursing Courses`, and close on `Escape`.
  - Theme modes: Light default, Dark persistence across reload, and live OS `prefers-color-scheme` reactivity in System mode.
  - Mobile (`375x812`): `mobile-navigation-drawer` opens/closes with `Escape`, shows `NCLEX-RN` & `NCLEX-PN`, excludes `All Nursing Courses`, and has zero horizontal overflow.
  - Transferred routes (`/study-guide`, `/study-guide/medical-surgical`, `/study-guide/medical-surgical/cardiovascular-disorders`, `/features`, `/educators`, `/dashboards/nclex-rn`): all returned HTTP `200` with zero horizontal overflow. (On `/dashboards/nclex-rn` in production mode without a live backend, `LiveGuardProvider` intentionally threw its fail-closed guard error as expected by Phase L.2.)

---

## 18. Remaining Limitations

- A standalone public `/cart` shopping-cart drawer/page is not implemented because PrepFord-N's commerce flow is subscription-package-based (`/subscriptions` -> `/pages/subscriptions`).
- Public navbar notifications are currently housed inside the learner dashboard (`PrepFordWorkspaceNav`).

---

## 19. Recommended Next Phase

1. Connect live Castoline/Strata backend environment variables in staging and run `npm run qa:browser` with authenticated RN and PN test accounts.
2. Optionally surface `PrepFordWorkspaceNav`'s notification bell into the public navbar `ProfileMenu` if public-site notification visibility is desired.
