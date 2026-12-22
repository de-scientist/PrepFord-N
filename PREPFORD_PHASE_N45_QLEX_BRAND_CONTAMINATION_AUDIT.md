# PREPFORD — PHASE N.4.5 QLEX BRAND CONTAMINATION AUDIT

**Date:** 2026-12-22  
**Workstream:** G — Complete Brand Consistency Audit

---

## 1. Audit Scope

Audited all active PrepFord user-facing journeys:
1. Public homepage & navbar
2. Public authentication (`/auth/login`, `/auth/register`, `/auth/support`)
3. RN & PN learner dashboards (`/dashboards/nclex-rn/*`, `/dashboards/nclex-pn/*`)
4. Dashboard navbar & sidebar navigation
5. Global search (`SeekModal`, `SeekResultCard`, `seekBrandConfig.ts`)
6. Exam-session pages (`src/app/web/(livexams)/nclex-{rn,pn}/vista/exam/(layout)/*`)
7. Message Support & PrepFord AI

## 2. References Discovered & Actions Taken

| Location | Finding | Classification | Action Taken |
| :--- | :--- | :--- | :--- |
| `src/app/dashboards/nclex-rn/auth/login/page.tsx` | Legacy Castoline/Qlex split-card login page (`loginFoto.jpg`, `Welcome to ...`) | Active user-facing contamination | Replaced with `<PrepFordLoginForm defaultPathway="NCLEX_RN" />` |
| `src/app/dashboards/nclex-pn/auth/login/page.tsx` | Legacy Castoline/Qlex split-card login page (`loginFoto.jpg`, `Welcome to ...`) | Active user-facing contamination | Replaced with `<PrepFordLoginForm defaultPathway="NCLEX_PN" />` |
| `src/app/dashboards/nclex-{rn,pn}/auth/logout/page.tsx` | Legacy `indigo-100/purple-100` gradient & `loginFoto.jpg` | Active user-facing contamination | Updated to PrepFord teal palette & `/images/illustrations/prepford-landing-hero.png` |
| `src/app/web/(livexams)/nclex-{rn,pn}/vista/exam/(layout)/*/partials/UpperStickyNavBar.tsx` (16 files) | Referenced `/logo/logo.png` and `/logo/logo-dark.png` | Active user-facing contamination | Updated all 16 files to `/prepford-logo.png` |
| `src/app/web/(livexams)/nclex-{rn,pn}/includes/footer/Footer.tsx` | Displayed `&copy; Castoline` | Active user-facing contamination | Updated to `PrepFord NCLEX` |
| `src/app/web/(livexams)/partials/auth/AlertModal.tsx` | Used Qlex `bg-indigo-600` header/CTA | Active user-facing contamination | Updated to PrepFord `#0A6265` / `#193B42` |
| `src/app/dashboards/{ati-teas,hesi-a2,lpn-nursing,rn-nursing}/includes/footer/Footer.tsx` | Contains `Qlex Nursing` | Out-of-scope (`notFound()` enforced at layout) | Preserved untouched per preservation rules |
| `src/lib/api/api/api.ts`, `siteHeaders.ts`, `loginService.ts` | Internal backend/contract identifiers (`castoline`, `x-casto-*`) | Legitimate backend integration | Preserved untouched |
