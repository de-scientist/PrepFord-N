# PREPFORD-N — PHASE N.2 SIDEBAR NAVIGATION VERIFICATION

**Date:** 2026-12-18  
**Audited Files:** `src/components/dashboards/learner/dashboardNavigation.ts`, `src/components/dashboards/learner/PrepFordDashboardSidebar.tsx`

---

## 1. Complete Sidebar Item Audit (18 RN + 18 PN Items)

Verified from `getDashboardNavGroups()` in `dashboardNavigation.ts` and `tests/phase-n1-remediation.test.ts` (`SIDEBAR-01`, `SIDEBAR-02`).

| Pathway | Navigation Label | Destination (`{slug}` = `nclex-rn` \| `nclex-pn`) | Code & Route File | Automated Test | Browser Test | Result |
|---|---|---|---|---|---|---|
| RN & PN | Dashboard | `/dashboards/{slug}` | `page.tsx` exists | PASS (`SIDEBAR-01`, `SIDEBAR-02`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN / PN | RN Client Needs / PN Client Needs | `/dashboards/{slug}/vista/client-needs` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Performance | `/dashboards/{slug}/vista/performance` | `page.tsx` exists (fixed N2-02) | PASS (`SIDEBAR-01`, `N2-02`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | CAT Simulator | `/dashboards/{slug}/vista/assessment/cat` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Readiness (RAT) | `/dashboards/{slug}/vista/assessment/rat` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | StandAlone Quiz | `/dashboards/{slug}/vista/assessment/standalone` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Exam Reports | `/dashboards/{slug}/vista/assessment/exams/reports/absolute` | `page.tsx` exists; `activeMatchPrefixes` for `reports` & `results` | PASS (`SIDEBAR-01`, `SIDEBAR-02`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Study Library | `/dashboards/{slug}/vista/study/hub` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Subjects | `/dashboards/{slug}/vista/learning/subjects/distinct/overview` | `page.tsx` exists; `activeMatchPrefixes` for `learning/subjects` | PASS (`SIDEBAR-01`, `SIDEBAR-02`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Flashcards | `/dashboards/{slug}/vista/study/flashcards` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Notes | `/dashboards/{slug}/vista/study/notes` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Bookmarks | `/dashboards/{slug}/vista/study/bookmarks` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Video Lectures | `/dashboards/{slug}/vista/study/videos` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | PrepFord AI | `action: "open-ai"` | Opens `PrepFordAiDrawer` | PASS (`SIDEBAR-01`) | PASS (header trigger verified locally) | **PASS (Automated + Local Header)** |
| RN & PN | Community | `/dashboards/{slug}/vista/community` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Message Support | `/dashboards/{slug}/vista/support` | `page.tsx` exists (fixed N2-03) | PASS (`SIDEBAR-01`, `N2-03`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Plans & Billing | `/dashboards/{slug}/vista/subscriptions` | `page.tsx` exists (fixed N2-03) | PASS (`SIDEBAR-01`, `N2-03`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |
| RN & PN | Profile & Settings | `/dashboards/{slug}/vista/profile` | `page.tsx` exists | PASS (`SIDEBAR-01`) | BLOCKED (auth) | **PASS (Automated) / BLOCKED (Browser)** |

---

## 2. Unauthenticated & Mobile Observations

- **Unauthenticated Sidebar:** On `http://localhost:3000/dashboards/nclex-rn` and `nclex-pn`, the sidebar fails closed with `"Pathway Unavailable"` and a `"Candidate Sign In"` link to `/auth/login`.
- **Authenticated Click-Through & Nested Active States:** Automated unit tests confirm `activeMatchPrefixes` for `Exam Reports` (`reports/*`, `results/*`) and `Subjects` (`learning/subjects/*`). Live interactive click-through remains **BLOCKED** pending authenticated RN/PN sessions.
