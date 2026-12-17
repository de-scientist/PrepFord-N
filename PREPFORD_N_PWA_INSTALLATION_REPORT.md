# PREPFORD-N — PWA INSTALLATION REPORT

**Date:** 2026-12-17  
**Phase:** Phase Three — PrepFord Install App Experience  

---

## 1. Functional Reference & Architecture

- **Reference:** QuizNurse (`C:\Users\gitau\Documents\Nurvia-Prep\src\components\pwa\PwaInstallProvider.tsx`, `pwa-install-scheduler.ts`, `InstallAppButton.tsx`, `public/sw.js`).
- **PrepFord Implementation:**
  - `src/components/pwa/pwa-install-scheduler.ts` — Preserves QuizNurse's `POPUP_VISIBLE_DURATION_MS` (3s), `POPUP_RECURRENCE_INTERVAL_MS` (10m), `SNOOZE_MS` (3d), `DISMISS_MS` (30d), and permanent dismissal on install initiation/completion, namespaced to `prepford:pwa-install-*`.
  - `src/components/pwa/PwaInstallProvider.tsx` — PrepFord-branded contextual install prompt (`#0A6265`, `#193B42`, `#F1F6F4`), native `beforeinstallprompt` handling for Android/desktop Chromium, `appinstalled` & `display-mode: standalone` detection, iOS Safari step-by-step instructions modal (`Share` → `Add to Home Screen` → `Add`), and route-level suppression on `/auth/*` and `/vista/exam*` so login and live exams are never interrupted.
  - `src/components/pwa/InstallAppButton.tsx` — Reusable PrepFord install trigger button (auto-hidden when already installed).
  - `src/app/layout.tsx` — Mounted `<PwaInstallProvider>` at root layout.
  - `src/app/manifest.ts` — Standalone display mode, `#142B4A` theme color, `#F8FAFC` background color (aligned with `layout.tsx` & `BRAND-K3-03`), and verified PrepFord icon assets (`16x16`, `32x32`, `180x180`, `1024x1024`).
  - `public/sw.js` — Registers `prepford-shell-v1` for public shell & static icon caching only; explicitly excludes `/api/`, `/_next/data/`, `/auth/`, `/dashboards/`, and `/vista/exam` from caching. Full offline exam functionality is **not** claimed.

---

## 2. Verification

- Verified via `tests/pwa-install.test.ts` (manifest, icons, service worker exclusions, scheduler cadence/snooze/dismissal, and route suppression).
