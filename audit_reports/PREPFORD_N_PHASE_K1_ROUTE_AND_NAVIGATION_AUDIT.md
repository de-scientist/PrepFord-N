# PREPFORD-N — PHASE K.1
# Route & Navigation Audit

**Date:** 2026-12-02
**Product Brand:** **PrepFord NCLEX**

---

## 1. Active Learner-Facing Route Inventory

### Public Discovery Routes (Indexable)
- `/` — PrepFord NCLEX Home (Hero, RN & PN Pathway Cards, Question Showcase, Study Preview, Testimonials, GEO/AEO FAQs, Final CTA)
- `/nclex-rn` — NCLEX-RN Overview & Interactive Sample Question
- `/nclex-pn` — NCLEX-PN Overview & Interactive Sample Question
- `/study-guide` (rewrites to `/pages/notes`) — Public 7-Domain Study Guide
- `/pages/subscriptions` (and `/subscriptions`) — Learner Subscription Plans
- `/pages/faqs` (and `/faq`) — PrepFord NCLEX FAQs
- `/pages/about-us` (and `/about`) — About PrepFord NCLEX
- `/pages/blogs` — Learning Hub & Blog
- `/pages/reviews` (and `/testimonials`) — Candidate Testimonials
- `/pages/contact-us` (and `/contact`) — Candidate Support & Contact
- `/pages/privacy-policy`, `/pages/terms-of-service` — Governance & Legal

### Authentication Routes (`noindex, nofollow`)
- `/auth/login` (and `/sign-in`), `/auth/register` (and `/sign-up`), `/auth/recovery/password`, `/auth/logout`

### Independent NCLEX-RN Learner Workspace (`noindex, nofollow`)
- `/dashboards/nclex-rn` — RN Dashboard Hub (6-step CJMM)
- `/dashboards/nclex-rn/vista/assessment/cat` — RN CAT Assessment
- `/dashboards/nclex-rn/vista/assessment/rat` — RN RAT Readiness Assessment
- `/dashboards/nclex-rn/vista/assessment/standalone` — RN StandAlone Assessment
- `/dashboards/nclex-rn/vista/client-needs` — RN 8-Domain Client Needs (`MOC..PPT`)
- `/dashboards/nclex-rn/vista/performance` — RN Performance Analytics & Attempt Comparison
- `/dashboards/nclex-rn/vista/study/{hub,flashcards,notes,bookmarks,videos}` — RN Study Ecosystem
- `/dashboards/nclex-rn/vista/{subscriptions,profile,support}` — RN Account & Support

### Independent NCLEX-PN Learner Workspace (`noindex, nofollow`)
- `/dashboards/nclex-pn` — PN Dashboard Hub (4-step Procedural Care)
- `/dashboards/nclex-pn/vista/assessment/cat` — PN CAT Assessment
- `/dashboards/nclex-pn/vista/assessment/rat` — PN RAT Readiness Assessment
- `/dashboards/nclex-pn/vista/assessment/standalone` — PN StandAlone Assessment
- `/dashboards/nclex-pn/vista/client-needs` — PN 8-Domain Client Needs (`COC..PPA`)
- `/dashboards/nclex-pn/vista/performance` — PN Performance Analytics & Attempt Comparison
- `/dashboards/nclex-pn/vista/study/{hub,flashcards,notes,bookmarks,videos}` — PN Study Ecosystem
- `/dashboards/nclex-pn/vista/{subscriptions,profile,support}` — PN Account & Support

---

## 2. Removed / Blocked Out-of-Scope Routes

- `/dashboards/admin` — **Deleted & blocked** (404 via `isExcludedNonNclexPath`).
- `/admin` — **Blocked** (404 via `isExcludedNonNclexPath`).
- `/pages/entrance` — **Replaced with server redirect** to `/#nursing-pathways` (removed from public navbar, footer, and `SITE_LINKS`).
- Legacy non-NCLEX tracks (`/dashboards/ati-teas`, `/dashboards/hesi-a2`, `/dashboards/lpn-nursing`, `/dashboards/rn-nursing`, `/pages/exams/ati-teas`, `/pages/exams/hesi-a2`, etc.) — **Blocked** (404 via `nclexRouteBoundary.ts` and `notFound()` layouts).
