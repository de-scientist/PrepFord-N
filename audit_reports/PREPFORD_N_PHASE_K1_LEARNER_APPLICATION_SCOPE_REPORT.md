# PREPFORD-N — PHASE K.1
# Learner Application Scope Report

**Date:** 2026-12-02
**Product Brand:** **PrepFord NCLEX**
**Supported Pathways:** Exactly two — **NCLEX-RN** and **NCLEX-PN**

---

## 1. Product Scope Enforcement

PrepFord NCLEX is established strictly as a complete, standalone learner-facing NCLEX preparation application:

- **Two Independent Entry Points:** `Explore NCLEX-RN` (`/nclex-rn`) and `Explore NCLEX-PN` (`/nclex-pn`).
- **Two Independent Workspaces:** `/dashboards/nclex-rn` and `/dashboards/nclex-pn`.
- **Zero Combined Programme Selector:** No "All Nursing Programs", no combined RN/PN dashboard, no TEAS/HESI/GED/LPN-school/RN-school programme selectors.
- **Zero Administrative Application:** No `/dashboards/admin`, no `AdminConsoleWorkspace`, no admin persona or role switcher.

---

## 2. Complete 33-Item Learner Feature Validation Summary

| # | Feature | Status | Primary Surface |
|---|---|---|---|
| 1 | Public landing page | Verified | `/` |
| 2 | RN and PN pathway entry | Verified | `/nclex-rn`, `/nclex-pn`, `/#nursing-pathways` |
| 3 | Authentication interfaces | Verified | `/auth/login`, `/auth/register`, `/auth/recovery/*` |
| 4 | Individual RN dashboard | Verified | `/dashboards/nclex-rn` |
| 5 | Individual PN dashboard | Verified | `/dashboards/nclex-pn` |
| 6 | Client Needs workspaces | Verified | `/dashboards/nclex-{rn,pn}/vista/client-needs` |
| 7 | CAT | Verified | `/dashboards/nclex-{rn,pn}/vista/assessment/cat` |
| 8 | RAT | Verified | `/dashboards/nclex-{rn,pn}/vista/assessment/rat` |
| 9 | StandAlone assessments | Verified | `/dashboards/nclex-{rn,pn}/vista/assessment/standalone` |
| 10 | Examination runner | Verified | `src/components/assessments/FrontendExamRunner.tsx` |
| 11 | Tutor Mode | Verified | On-demand rationale check inside `FrontendExamRunner` |
| 12 | Assessment Mode | Verified | Deferred evaluation until submission & review |
| 13 | Question navigation | Verified | Bidirectional in RAT/StandAlone; forward-only in CAT |
| 14 | SATA validation | Verified | Exact selection-count upper-bound & submit enforcement |
| 15 | Clinical scenarios & exhibits | Verified | Structured EHR-style scenario & lab/vitals exhibit cards |
| 16 | Timers | Verified | Live elapsed timer with show/hide toggle |
| 17 | Flags & scratchpads | Verified | Per-question flagging and expandable note scratchpad |
| 18 | Submission & examination review | Verified | Score summary, Client Needs breakdown, full item-by-item rationale review |
| 19 | Study Library | Verified | `/dashboards/nclex-{rn,pn}/vista/study/hub` |
| 20 | Flashcards | Verified | `/dashboards/nclex-{rn,pn}/vista/study/flashcards` |
| 21 | Spaced repetition | Verified | SM-2 algorithm (`applySm2Rating` via `service.ts`) |
| 22 | Notes | Verified | `/dashboards/nclex-{rn,pn}/vista/study/notes` |
| 23 | Bookmarks | Verified | `/dashboards/nclex-{rn,pn}/vista/study/bookmarks` |
| 24 | Video resources | Verified | `/dashboards/nclex-{rn,pn}/vista/study/videos` |
| 25 | Performance analytics | Verified | `/dashboards/nclex-{rn,pn}/vista/performance` |
| 26 | Attempt comparisons | Verified | Side-by-side comparison tab in `PerformanceIntelligenceWorkspace` |
| 27 | Question review history | Verified | Searchable question log in `PerformanceIntelligenceWorkspace` |
| 28 | Profile & security settings | Verified | `/dashboards/nclex-{rn,pn}/vista/profile` |
| 29 | Learner subscription interfaces | Verified | `/dashboards/nclex-{rn,pn}/vista/subscriptions` & `/pages/subscriptions` |
| 30 | Support & feedback | Verified | `/dashboards/nclex-{rn,pn}/vista/support` & `/pages/contact-us` |
| 31 | Notifications | Verified | Interactive bell popover in `PrepFordWorkspaceNav` |
| 32 | Mobile navigation | Verified | Public drawer (`Navbar`) + Workspace drawer (`PrepFordWorkspaceNav`) |
| 33 | Public Study Guide & FAQs | Verified | `/study-guide`, `/pages/faqs`, `/pages/about-us`, `/pages/blogs`, `/pages/reviews` |
