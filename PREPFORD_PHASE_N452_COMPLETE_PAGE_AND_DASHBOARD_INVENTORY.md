# PREPFORD — PHASE N.4.5.2 COMPLETE PAGE AND DASHBOARD INVENTORY

**Date:** 2026-12-22  
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`

---

## 1. Dashboard & Page Architecture Inventory

| Area | Path / Component | Classification | Action |
|---|---|---|---|
| **Active RN Dashboard** | `src/app/dashboards/nclex-rn/page.tsx` -> `FrontendDashboardHub.tsx` | Active and required | Preserve |
| **Active PN Dashboard** | `src/app/dashboards/nclex-pn/page.tsx` -> `FrontendDashboardHub.tsx` | Active and required | Preserve |
| **Consolidated Dashboard Chrome** | `PrepFordWorkspaceNav.tsx`, `PrepFordDashboardSidebar.tsx`, `dashboardNavigation.ts` | Shared dependency | Preserve |
| **Superseded Dashboard View** | `src/components/dashboards/learner/LearnerDashboardView.tsx` | Obsolete or superseded | **Removed** (0 imports in `src/`) |
| **Legacy RN/PN Navbars & Sidebars** | `src/app/dashboards/nclex-{rn,pn}/includes/{navbar,sidebar}/**` | Obsolete or superseded | **Removed** (0 imports outside `includes/`) |
| **Active RN/PN Footers** | `src/app/dashboards/nclex-{rn,pn}/includes/footer/Footer.tsx` | Active and required | Preserve (imported by `layout.tsx`) |
| **Excluded Non-NCLEX Dashboards** | `src/app/dashboards/{ati-teas,hesi-a2,lpn-nursing,rn-nursing}/**` | Blocked at middleware (`404`) | Preserved per `nclexRouteBoundary.ts` recoverability rule (Qlex footer fixed) |
| **RN/PN Assessment Pages** | `cat`, `rat`, `standalone`, `exams/*`, `assessments/*` | Active and required | Preserve |
| **RN/PN Live Exam Layouts (16)** | `src/app/web/(livexams)/nclex-{rn,pn}/vista/exam/(layout)/{atlas,cascade,classic,generic,glacial,orbit,pulse,zen}/page.tsx` | Pathway-specific | Preserve & remediate |
| **Public Marketing & Auth Pages** | `src/app/(web)/**`, `src/app/(web)/auth/**` | Active and required | Preserve |
| **Access Gate Helper** | `src/components/common/dashboards/modals/DashboardsAccessGate.tsx` | Shared dependency | Preserve |
