# PREPFORD-N — PHASE K
# Learner Experience Report (Dashboards, Auth, Analytics & Supporting Modules)

**Date:** 2026-12-02  
**Status Summary:** **Implemented (Dev Fixture Mode)**

---

## 1. Authentication & Application Shell
- `/auth/login` preserves the approved full-page two-column `AuthSplitLayout`, client-side validation, and loading skeletons, now augmented with `DevAuthQuickPanel` for instant RN Learner, PN Learner, or Admin dev access without external backend calls.
- Both `/dashboards/nclex-rn` and `/dashboards/nclex-pn` layouts mount `PrepFordWorkspaceNav`, providing responsive navigation, unread Notifications popover, pathway badge, Dev Role Switcher, Admin link, and Sign Out.

## 2. RN & PN Learner Dashboards
- **Component:** `src/components/dashboards/learner/FrontendDashboardHub.tsx`
- **Features:** Personalized welcome, distinct RN 6-step CJMM vs. PN 4-step Procedural Care header strip, Simulated Readiness KPI, Average Score, Study Streak, Study Studio summary, dedicated CAT / RAT / StandAlone launch cards, Performance Trajectory chart, Client Needs Mastery chart, Weak-Area Priority Focus recommendations, Recent Activity log, and Study Studio quick actions.

## 3. Performance Intelligence Analytics
- **Routes:** `/dashboards/nclex-{rn,pn}/vista/performance`
- **Component:** `src/components/dashboards/learner/PerformanceIntelligenceWorkspace.tsx`
- **Features:** Assessment mode filters (`All`, `CAT`, `RAT`, `StandAlone`), KPI cards, longitudinal area trend chart, readiness tier donut chart, Client Needs mastery bar chart, side-by-side **Attempt Comparison** selector (up to 2 attempts), and a searchable **Question Review Log** with `Incorrect only` toggle.

## 4. Supporting Modules & Admin Console
- **Subscriptions (`/vista/subscriptions`):** RN/PN plan catalog, interval toggle, promo code validation (`FUTURENURSE`, `PREPFORD10`, `CLINICAL20`), commercial transparency notice, and dev preview activation.
- **Profile & Security (`/vista/profile`):** 4-tab interface (Personal, Preferences, Subscription, Security & Active Device Sessions with session revocation).
- **Support & Feedback (`/vista/support`):** Validated ticket/feedback form with simulated ticket ID confirmation + expandable FAQs.
- **Admin Console (`/dashboards/admin`):** 6-tab administrative suite (Overview, live Question Bank CRUD, Exam Blueprints, Users & Roles, Monetization, and Audit Log).
