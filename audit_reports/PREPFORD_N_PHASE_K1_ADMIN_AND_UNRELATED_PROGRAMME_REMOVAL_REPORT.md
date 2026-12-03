# PREPFORD-N — PHASE K.1
# Administrative & Unrelated Programme Removal Report

**Date:** 2026-12-02
**Status:** **COMPLETE — VERIFIED BY AUTOMATED & BROWSER TESTS**

---

## 1. Administrative Experience Removals

| Item Removed / Modified | Action Taken | File Path |
|---|---|---|
| Admin Dashboard Route | **Deleted** | `src/app/dashboards/admin/page.tsx` (and directory) |
| Admin Console Component | **Deleted** | `src/components/admin/AdminConsoleWorkspace.tsx` (and directory) |
| Workspace Nav Admin Links & Role Switcher | **Removed** desktop Admin link, mobile Admin link, and `<option value="admin">` switcher | `src/components/dashboards/learner/PrepFordWorkspaceNav.tsx` |
| Dev Auth Quick Panel Admin Button | **Removed** Admin Console button & admin copy; gated panel out of production builds | `src/components/auth/DevAuthQuickPanel.tsx` |
| Admin Role & Data Types | **Removed** `admin`, `exam_manager`, `content_manager`, `FrontendAdminUser`, `FrontendAuditEvent` | `src/lib/frontend-data/types.ts` |
| Admin Provider Methods | **Removed** `createQuestion`, `listAdminUsers`, `listAuditEvents` | `src/lib/frontend-data/provider.ts`, `src/lib/frontend-data/devFixtureProvider.ts` |
| Admin Fixture Datasets | **Removed** `admin`/`exam_manager`/`content_manager` profiles, `DEV_ADMIN_USERS`, `DEV_AUDIT_EVENTS` | `src/lib/frontend-data/devFixtures.ts` |
| Route Boundary Enforcement | **Added** `"admin"` to `EXCLUDED_NON_NCLEX_TRACKS` so `/dashboards/admin` and `/admin` return 404 | `src/lib/config/nclexRouteBoundary.ts` |
| Robots Disallow | **Added** `/admin` to `robots.ts` disallow rules | `src/app/robots.ts` |

---

## 2. Unrelated Programme-Selection Removals

| Item Removed / Modified | Action Taken | File Path |
|---|---|---|
| "All Nursing Programs" dropdown link | **Removed** from public header dropdown; renamed dropdown to **NCLEX Pathways** with only NCLEX-RN & NCLEX-PN | `src/app/(web)/includes/navbar/index.tsx` |
| "Course Catalogue" (`/pages/entrance`) footer link | **Removed** from public footer | `src/app/(web)/includes/footer/index.tsx` |
| Generic Programme Selector (`/pages/entrance`) | Replaced with server redirect to `/#nursing-pathways` | `src/app/(web)/pages/entrance/page.tsx` |
| `SITE_LINKS` public navigation JSON-LD | **Removed** `/pages/entrance`, `/dashboards/*`, `/auth/*` | `src/lib/config/siteLinks.ts` |
| Out-of-scope legacy exam tracks (`ati-teas`, `hesi-a2`, `lpn-nursing`, `rn-nursing`, `ged`, `cna`, `praxis`, etc.) | Verified blocked via `isExcludedNonNclexPath` and `notFound()` layouts + disallowed in `robots.ts` | `src/lib/config/nclexRouteBoundary.ts`, `src/app/robots.ts` |

---

## 3. Learner Functionality Preserved

Removing administrative interfaces did NOT impact any learner-facing capability:
- Study Library, Flashcards, Notes, Bookmarks, and Videos remain fully functional.
- CAT, RAT, StandAlone, Client Needs, and Performance Analytics remain intact.
- Learner Subscriptions, Profile/Security, Support, and Notifications remain intact.
