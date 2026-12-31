# PREPFORD PHASE N.5.1-Y — ROUTE BRANDING MATRIX

**Date:** 2027-01-01  
**Product:** PrepFord (`https://www.prepford.com`)  

| Surface Group | Route / Component | Pathway | Brand Identity | Legacy Leaks | Visual / Automated Verification |
|---|---|---|---|---|---|
| Public Home | `/` | Shared | PrepFord NCLEX | 0 | `qa:matrix` 8/8 PASS, `N51Y-INVENTORY-04` PASS |
| RN Landing | `/nclex-rn` | NCLEX-RN | PrepFord NCLEX | 0 | `qa:matrix` 8/8 PASS, `N51Y-INVENTORY-04` PASS |
| PN Landing | `/nclex-pn` | NCLEX-PN | PrepFord NCLEX | 0 | `qa:matrix` 8/8 PASS, `N51Y-INVENTORY-04` PASS |
| Study Guide | `/study-guide` | Shared | PrepFord NCLEX | 0 | `qa:matrix` 8/8 PASS, `N51Y-INVENTORY-04` PASS |
| Auth Login | `/auth/login` | Shared | PrepFord NCLEX | 0 | `qa:matrix` 8/8 PASS, `AuthSplitLayout` |
| Auth Register | `/auth/register` | Shared | PrepFord NCLEX | 0 | `N51Y-INVENTORY-04` PASS, `AuthSplitLayout` |
| Auth Logout / Recovery / Support / Validate | `/auth/logout`, `/auth/recovery/*`, `/auth/support`, `/auth/validate` | Shared | PrepFord NCLEX (`#245558`/`#12353B`/`#FBF9F4`) | 0 | `N51Y-AUTH-UI-05` PASS |
| Public Info Pages | `/features`, `/editorial-policy`, `/educators` | Shared | PrepFord NCLEX | 0 | `N51Y-INVENTORY-04` PASS |
| RN & PN Dashboards | `/dashboards/nclex-rn`, `/dashboards/nclex-pn` | RN / PN Isolated | PrepFord NCLEX + Pathway Badge | 0 | `qa:matrix` 16/16 PASS, `qa:browser` PASS |
| RN & PN Account & Security | `/dashboards/nclex-{rn,pn}/auth/account/*` | RN / PN Isolated | PrepFord NCLEX (`#245558`/`#478684`/`#C79C5E`) | 0 | `N51Y-AUTH-UI-05` PASS |
| RN & PN Subjects & Outlines | `/dashboards/nclex-{rn,pn}/vista/learning/subjects/*` | RN / PN Isolated | PrepFord NCLEX | 0 | `N51Y-INVENTORY-04` PASS |
| RN & PN Exam Overviews, Progress, Results & Reports | `/dashboards/nclex-{rn,pn}/vista/assessment/exams/*` | RN / PN Isolated | PrepFord NCLEX (`#245558`/`#12353B`/`#F4DCAE`) | 0 | `N51Y-INVENTORY-04` PASS |
| All 16 Exam Runners | `/web/nclex-{rn,pn}/vista/exam/{atlas,cascade,classic,generic,glacial,orbit,pulse,zen}` | RN / PN Isolated | PrepFord NCLEX + Pathway Pill | 0 | `N51W-BRAND-01`, `N51X-EXAM-02`, `N51Y-INVENTORY-04` PASS |
| Reported Vista PN Generic Route | `https://www.prepford.com/web/nclex-pn/vista/exam/generic?mode=Exam&identifier=3046b0d5-7254-4c57-8c2c-33e29391970c` | NCLEX-PN | `PrepFord NCLEX` + `NCLEX-PN` badge | 0 | Live browser inspection PASS (HTTP 200) |
| Flashcards & Study Hub | `FlashcardsView.tsx`, `StudyHubView.tsx` | RN / PN Isolated | PrepFord NCLEX | 0 | `qa:browser` PASS, `N51Y-INVENTORY-04` PASS |
