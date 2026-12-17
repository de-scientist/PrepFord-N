# PrepFord-N vs PREform Feature Parity Matrix

**Target Repository:** `C:\Users\gitau\Documents\PrepFord-N` (`main` @ `4b6f67d`)  
**Reference Repository:** `C:\Users\gitau\Documents\PREform` (`feature/dotnet-backend-migration` @ `c84bb73`)  
**Date:** 2026-12-11

## Classifications
- **PRESENT**: Already implemented and working.
- **PARTIAL**: Exists but lacks PREform functionality or presentation.
- **MISSING**: Not implemented in PrepFord-N.
- **INCOMPATIBLE**: Requires adaptation to PrepFord-N architecture.
- **NOT APPLICABLE**: Outside the RN/PN product scope.

---

## 1. Navigation, Header & Footer

| Reference feature | PREform implementation | PrepFord-N equivalent | Gap | Required action |
|---|---|---|---|---|
| **Desktop Navbar & Brand Wordmark** | `PublicHeader` (`apps/web/src/components/layout/public-header.tsx`): sticky `bg-card border-b border-border/60`, stacked `Prep` (`text-secondary`) / `Ford` (`text-foreground`) serif wordmark, semantic tokens | `Navbar` (`src/app/(web)/includes/navbar/index.tsx`): hardcoded `bg-white dark:bg-slate-900`, `PrepFord / NCLEX` wordmark, custom dropdown state | **PARTIAL** — Visual tokens, dropdown structure, and interactive parity differ from PREform | Refactor `Navbar` to match PREform's `PublicHeader` layout, semantic tokens, and keyboard/outside-click/Escape behavior |
| **Nursing Pathways Dropdown** | `NavigationMenu` dropdown with `NCLEX-RN`, `NCLEX-PN`, and `All Nursing Courses` | `NCLEX Pathways` dropdown with `NCLEX-RN` and `NCLEX-PN` (excludes `All Nursing Courses`) | **PARTIAL** — Needs PREform `NavigationMenu` styling, badges (`RN Pathway` / `PN Pathway`), and semantic tokens; must keep `All Nursing Courses` excluded | Update `Nursing` dropdown to PREform design while strictly excluding `All Nursing Courses` |
| **Study Guide Dropdown** | `Study Guide` link + dropdown with `All Study Guides` + 7 nursing domains (`/study-guide/*`) | Plain `Study Guide & Notes` link to `/study-guide` (rewritten to `/pages/notes`) | **MISSING** — No Study Guide dropdown and `/study-guide` rewrites to 2-card `/pages/notes` | Add `Study Guide` dropdown with all 7 domains and implement `/study-guide` public pages |
| **Products & Pricing Dropdown** | `Products & Pricing` link + dropdown (`Compare Subscription Plans`, `All Courses & Question Banks`, `Free Sample Questions`, `Platform Features`) | Plain `Products & Pricing` link to `/pages/subscriptions` | **PARTIAL** — Missing dropdown menu and `/features` destination | Add `Products & Pricing` dropdown mapped to PrepFord-N routes (`/pages/subscriptions`, `/courses`, `/courses?type=practice`, `/features`) |
| **More Dropdown** | `More` dropdown (`Testimonials`, `Blog`, `Study Guides`, `Help & FAQ`, `About PrepFord`, `Contact`) with icons and descriptions | `More` dropdown (`Candidate Testimonials`, `Learning Hub & Blog`, `Help & FAQs`, `About PrepFord NCLEX`, `Contact Us`) without descriptions | **PARTIAL** — Missing `Study Guides` entry, descriptions, and PREform popover styling | Align `More` dropdown items, descriptions, icons, and right-aligned popover styling |
| **Mobile Navigation Drawer** | `mobile-navigation-drawer` with Nursing Exam Prep cards, 9 nav links, theme toggle in header, and auth/account grid | `#mobile-navigation-menu` with RN/PN links, 6 nav links, theme row, and basic auth links | **PARTIAL** — Missing Study Guide/Features/Blog links, account quick-grid when signed in, and semantic tokens | Align mobile drawer structure, touch targets, Escape/focus restoration, and auth-aware controls |
| **Auth-Aware Header Controls** | Signed-in: `CartButton`, `NotificationPanel`, `ProfileMenu` (avatar, Profile, Courses, Subscriptions, Cart, Sign out). Signed-out: `Sign in` + `Create account` | Signed-in: `Dashboard` (`/dashboards/nclex-rn`) + `LogOut` (`/auth/logout`). Signed-out: `Sign In` + `Get Started` | **PARTIAL** — Missing `ProfileMenu`, `NotificationPanel` in public navbar, and clean sign-out action | Integrate PREform-style `ProfileMenu` and `NotificationPanel` wired to PrepFord-N's `useCurrentSystemUser` and `getFrontendDataService()` |
| **Public Footer** | `PublicFooter` (`public-footer.tsx`): `bg-card text-card-foreground`, 4-column grid, NCSBN disclaimer | `Footer` (`src/app/(web)/includes/footer/index.tsx`): hardcoded `bg-slate-900 text-slate-100`, 4-column grid, `Annex` modal | **PARTIAL** — Hardcoded dark-only footer styling; `/blog` and `/features` links missing | Update `Footer` to use theme-aware `bg-card text-card-foreground` tokens and preserve `Annex` modal |

---

## 2. Theme System & Iconography

| Reference feature | PREform implementation | PrepFord-N equivalent | Gap | Required action |
|---|---|---|---|---|
| **Light / Dark / System Theme** | `next-themes` (`attribute="class" defaultTheme="light" enableSystem`) + `ThemeSwitcher` 3-way dropdown (`Light`, `Dark`, `System`) | `PanelThemeContext` (supports `light`/`dark`/`system` in type, but `toggleTheme` only flips `light`/`dark`; inline script ignores `system`; no `matchMedia` listener) | **PARTIAL** — System mode not exposed in UI, not handled in SSR inline script, and no OS preference change listener | Upgrade `PanelThemeContext`, `layout.tsx` inline script, and `ThemeToggleButton` to full Light/Dark/System parity while preserving `PanelThemeContext` & `ExamThemeContext` |
| **Dashboard Theme Toggle** | Available in header/shell | `PrepFordWorkspaceNav` does NOT include `ThemeToggleButton` | **MISSING** — Learners in `/dashboards/nclex-rn` & `nclex-pn` cannot toggle theme from workspace nav | Add `ThemeToggleButton` (Light/Dark/System) to `PrepFordWorkspaceNav` |
| **Design Tokens (`globals.css`)** | `:root`, `.dark`, `@theme inline` with semantic variables (`--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--border`, `--ring`, etc.) | `globals.css` already has matching `:root`, `.dark`, `@theme inline` tokens, plus ECG keyframes | **PRESENT** — Core CSS tokens already match PREform; some components still use hardcoded `slate-*` classes | Audit and migrate hardcoded `bg-white` / `bg-slate-900` in navbar, footer, and shared components to semantic tokens |
| **Icon System** | `lucide-react` across all navbar, dropdown, dashboard, and UI components | `lucide-react` (`^0.525.0`) + `react-icons` (`^5.7.0` in footer/legacy auth) | **PARTIAL** — Navbar/dropdowns missing several PREform icons (`Library`, `FileCheck`, `HeartPulse`, `Brain`, `ShieldCheck`, `ChartNoAxesCombined`, `Newspaper`, `LogIn`, `UserRoundPlus`, `Bell`, `UserRound`) | Map and apply exact `lucide-react` icons from PREform across navbar, dropdowns, and transferred pages |

---

## 3. Public Pages & Learning Resources

| Reference feature | PREform implementation | PrepFord-N equivalent | Gap | Required action |
|---|---|---|---|---|
| **Homepage** | `home-client.tsx` with `HeroSection`, `ExamPathwayCards`, `QuestionLearningShowcase`, `StudyGuidePreview`, `TestimonialsPreview`, `FinalCTA` | `src/app/(web)/pages/home/home.tsx` already renders all 6 parity sections | **PRESENT** — Verified by `tests/preform-parity.test.ts` | Preserve existing homepage and verify theme/token consistency |
| **NCLEX-RN & NCLEX-PN Pages** | `/nclex-rn` & `/nclex-pn` with interactive sample questions & `ProductVideoPlayer` | `src/app/(web)/nclex-rn/` & `nclex-pn/` + `/pages/exams/nclex-rn` & `nclex-pn` | **PRESENT** — Verified by `tests/preform-parity.test.ts` | Preserve existing routes and interactive experiences |
| **Public Study Guide (`/study-guide`)** | `/study-guide`, `/study-guide/[category]`, `/study-guide/[category]/[subject]` powered by `STUDY_GUIDE_CATEGORIES` | `next.config.ts` rewrites `/study-guide` to `/pages/notes` (only 2 program cards); `src/lib/study-guide-data.ts` already exists | **MISSING** — Public 7-domain study guide index, category, and subject pages are not routed | Create `/study-guide`, `/study-guide/[category]`, and `/study-guide/[category]/[subject]` using `STUDY_GUIDE_CATEGORIES` and remove the `/study-guide` rewrite |
| **Platform Features (`/features`)** | `/features` (`features/page.tsx` + `page-client.tsx`) showcasing NGN EHR cases, rationales, CAT, study guide | Not present | **MISSING** — No `/features` route in PrepFord-N | Add `/features` page adapted to PrepFord-N's `TextImageSection` / UI primitives and routes |
| **For Educators (`/educators`)** | `/educators` (`educators/page.tsx`) | Footer links to `/pages/contact-us` | **MISSING** — No dedicated `/educators` page | Add `/educators` page linking to `/contact` |
| **Courses & Question Banks (`/courses`)** | `/courses` (`courses/page.tsx` + `page-client.tsx`) | `next.config.ts` rewrites `/courses` to `/pages/entrance` | **PARTIAL** — `/pages/entrance` exists; ensure `/courses` and `/courses?type=practice` resolve cleanly | Verify `/pages/entrance` theme & navigation compatibility |
| **Subscriptions & Pricing** | `/subscriptions` | `/pages/subscriptions` (rewritten from `/subscriptions`) | **PRESENT** — Uses PrepFord-N's `subscriptions` & checkout integration | Preserve existing subscription/checkout integration |
| **Blog & Learning Hub** | `/blog` & `/blog/[slug]` | `/pages/blogs` | **PARTIAL** — `/pages/blogs` exists, `/blog` not rewritten | Add `/blog` -> `/pages/blogs` rewrite in `next.config.ts` |
| **Testimonials, FAQ, About, Contact, Legal** | `/testimonials`, `/faq`, `/about`, `/contact`, `/privacy-policy`, `/terms-and-conditions` | `/pages/reviews`, `/pages/faqs`, `/pages/about-us`, `/pages/contact-us`, `/pages/privacy-policy`, `/pages/terms-of-service` (with rewrites for most) | **PRESENT** — Rewrites exist for `/testimonials`, `/faq`, `/about`, `/contact`; add `/privacy-policy` & `/terms-and-conditions` rewrites if needed | Preserve existing pages and add clean rewrites for `/privacy-policy` and `/terms-and-conditions` |

---

## 4. Learner Dashboard, Assessments & Backend Boundaries

| Reference feature | PREform implementation | PrepFord-N equivalent | Gap | Required action |
|---|---|---|---|---|
| **RN & PN Learner Dashboards** | `/dashboard/rn`, `/dashboard/pn`, `/dashboard/performance`, `/dashboard/study/*` | `/dashboards/nclex-rn`, `/dashboards/nclex-pn`, `vista/performance`, `vista/client-needs`, `vista/study/{hub,flashcards,notes,bookmarks,videos}` | **PRESENT** — Already implemented with `PrepFordWorkspaceNav` and Castoline/Strata BFF | Preserve all dashboard routes; add `ThemeToggleButton` to `PrepFordWorkspaceNav` |
| **Assessment Engine (CAT / RAT / StandAlone)** | Local PostgreSQL + .NET API | `CatWorkspace`, `RatWorkspace`, `StandAloneWorkspace`, `FrontendExamRunner`, `ExamThemeContext`, Castoline/Strata BFF + Phase L.2 integrity | **INCOMPATIBLE** — PREform backend is non-authoritative | Preserve PrepFord-N's assessment engine, Phase L.2 integrity guards, and `ExamThemeContext` untouched |
| **Admin Workspace** | `/admin/*` | Existing PrepFord-N admin/panel routes | **INCOMPATIBLE** — Uses PrepFord-N backend contracts | Preserve PrepFord-N admin routes |
| **Non-NCLEX Tracks (ATI TEAS, HESI A2, LPN)** | Excluded | Excluded via `nclexRouteBoundary.ts` | **NOT APPLICABLE** — Outside RN/PN product scope | Maintain exclusion |
