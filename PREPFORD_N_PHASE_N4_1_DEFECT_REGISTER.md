# PREPFORD-N — PHASE N.4.1 DEFECT REGISTER

**Date:** 2026-12-21

| Defect ID | Pathway | Area / File | Severity | Root Cause | Resolution / Status |
|---|---|---|---|---|---|
| **N41-DEF-01** | RN & PN | `backendAssessments.ts`, `liveBackendProvider.ts` | **P1 — High** | Sent `page`/`perPage` and read `totalPages`; backend expects `dynamicPage`/`dynamicPerPage` and returns `skewTotalPages`/`skewTotal`, truncating catalogues to 20 items (20/74 RN, 20/388 PN). | **FIXED** — Switched to `dynamicPage`/`dynamicPerPage` and `skewTotalPages ?? totalPages`; verified in tests + live probes. |
| **N41-DEF-02** | RN & PN | `backendAssessments.ts`, `liveBackendProvider.ts` | **P2 — Medium** | Transient backend HTTP 500/timeouts on `subjects/list/distinct` and `exams/list/distinct` failed immediately without retry. | **FIXED** — Added bounded 1-retry on 5xx/network error for GET catalogue fetches while preserving fail-closed errors. |
| **N41-DEF-03** | RN & PN | `exam/route.ts`, `subject/route.ts`, `course/route.ts` | **P2 — Medium** | `fetchtype=distinct` filters failed open (`return true`) when `assessmentGuidId`/`courseGuidId` was missing; `course/route.ts` checked `ALLOWED_PROGRAM_GUIDS` instead of `targetGuid`. | **FIXED** — Tightened all three `distinct` filters to fail closed on missing/mismatched GUID/ID. |
| **N41-DEF-04** | RN & PN | `liveBackendProvider.ts` (`listCourses`) | **P2 — Medium** | `listCourses` only fetched page 1 instead of paginating `skewTotalPages`. | **FIXED** — Added `dynamicPage`/`skewTotalPages` pagination and deduplication. |
| **N41-DEF-05** | RN & PN | `PanelThemeContext.tsx` | **P3 — Low** | `defaultTheme.footer` (and panel surfaces) defaulted to `"light"`, leaving `--footer-bg` `#FFFFFF` when `global` switched to `"dark"` (white text on white background). | **FIXED** — Defaulted panel surfaces to `"system"` and synced non-custom surfaces in `setTheme("global", ...)`. |
| **N41-DEF-06** | RN & PN | `nclex-rn/includes/footer/Footer.tsx`, `nclex-pn/includes/footer/Footer.tsx` | **P3 — Low** | Floating bottom-right `Support` button overlaps `Help & FAQs` footer link at `1280x800`. | **FIXED (CODE & TEST VERIFIED)** — Added `pb-20 md:pb-5 md:pr-36` clearance to RN/PN dashboard footers + regression test; browser visual re-check blocked by AUIT webview hang. |
| **F-02** | PN | End-to-end PN assessment lifecycle | **P1 — High** | Requires authorized subscribed PN learner account with remaining attempts. | **OPEN — BLOCKED ON ACCESS** |
