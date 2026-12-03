# PREPFORD-N — PHASE K.1
# Brand, Logo & Metadata Implementation Report

**Date:** 2026-12-02
**Established Product Brand:** **PrepFord NCLEX**
**Approved Logo Asset:** `/prepford-logo.png` (`public/prepford-logo.png`)

---

## 1. Brand Identity Standardization

All learner-facing brand constants, headers, footers, authentication surfaces, and metadata were upgraded from generic `PrepFord` to **PrepFord NCLEX**:

- `src/lib/brand.ts`: `BRAND.name = "PrepFord NCLEX"`, `BRAND.fullName = "PrepFord NCLEX"`, `BRAND.wordmarkLines = ["PrepFord", "NCLEX"]`, `BRAND.logo.assetPath = "/prepford-logo.png"`, `BRAND.logo.alt = "PrepFord NCLEX logo"`.
- `src/lib/config/config.ts`: `APP_NAME = "PrepFord NCLEX"`, `APP_TITLE = "PrepFord NCLEX"`, updated `APP_DESCRIPTION` and `SEO` metadata (`ogImage` fixed from missing `/images/og-banner.jpg` to verified `/images/illustrations/prepford-landing-hero.png`).
- `src/app/(web)/includes/navbar/index.tsx`: Stacked wordmark displays `PrepFord NCLEX` alongside `/prepford-logo.png`; mobile drawer and About link updated to `About PrepFord NCLEX`.
- `src/app/(web)/includes/footer/index.tsx`: Footer brand wordmark and copyright display `PrepFord NCLEX` with `/prepford-logo.png`.

---

## 2. Application-Wide Logo Audit & Fixes

| Surface | Previous State | Phase K.1 Fix |
|---|---|---|
| Public Header & Footer | `/prepford-logo.png` with `Prep Ford` wordmark | Upgraded wordmark to `PrepFord NCLEX` |
| Auth Split Layout (`AuthSplitLayout.tsx`) | **Broken** `<Image src="/logo.png" />` (404) on desktop & mobile | Fixed to `<Image src="/prepford-logo.png" />` with `PrepFord NCLEX` alt text |
| Workspace Navigation (`PrepFordWorkspaceNav.tsx`) | No logo displayed | Added approved `/prepford-logo.png` + `PrepFord NCLEX` brand link |
| RN & PN Dashboard Navbars (`includes/navbar/Navbar.tsx`) | Referenced `/logo/logo.png` and **missing** `/logo/logo-dark.png` (404) | Replaced with approved `/prepford-logo.png` on both light and dark modes; cleaned golfer emoji from search placeholder |
| Organization JSON-LD (`(web)/layout.tsx`) | Referenced missing `${SITE_URL}/logo.png` | Fixed to `${SITE_URL}/prepford-logo.png` |
| Favicon & App Icons (`src/app/layout.tsx`, `src/app/manifest.ts`) | Basic title/description only | Configured `/favicon.ico`, `/favicon-16x16.png`, `/favicon-32x32.png`, `/apple-touch-icon.png`, `/prepford-logo.png`, `themeColor`, and `manifest.ts` |

---

## 3. Browser Tab & Route Metadata Standardization

- **Root Layout (`src/app/layout.tsx`):** `title.default = "PrepFord NCLEX | NCLEX-RN & NCLEX-PN Exam Preparation"`, `title.template = "PrepFord NCLEX | %s"`.
- **Public Home (`src/app/(web)/page.tsx`):** `PrepFord NCLEX | Home — NCLEX-RN & NCLEX-PN Exam Preparation`.
- **Public Pathway Pages:** `PrepFord NCLEX | NCLEX-RN Exam Preparation` (`/nclex-rn`), `PrepFord NCLEX | NCLEX-PN Exam Preparation` (`/nclex-pn`).
- **Public Info Pages:** `PrepFord NCLEX | FAQs — NCLEX-RN & NCLEX-PN Exam Preparation` (`/pages/faqs`), `PrepFord NCLEX | About PrepFord NCLEX` (`/pages/about-us`).
- **Authentication Layout (`src/app/(web)/auth/layout.tsx`):** `PrepFord NCLEX | Candidate Sign In` with `robots: { index: false, follow: false }`.
- **RN & PN Dashboard Layouts & 26 Nested Routes:** Every learner route now exports server-side `Metadata` with pathway-specific titles (e.g., `PrepFord NCLEX | NCLEX-RN CAT Assessment`, `PrepFord NCLEX | NCLEX-PN Study Library`) and `robots: { index: false, follow: false }`.
