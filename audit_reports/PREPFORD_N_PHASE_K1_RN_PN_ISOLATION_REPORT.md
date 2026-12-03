# PREPFORD-N — PHASE K.1
# RN / PN Pathway Isolation Report

**Date:** 2026-12-02
**Supported Pathways:** `NCLEX_RN` (`/dashboards/nclex-rn`) and `NCLEX_PN` (`/dashboards/nclex-pn`)

---

## 1. Service & Data-Layer Isolation Verification

Verified by automated tests (`tests/phase-k-preform-parity.test.ts` and `tests/phase-k1-validation.test.ts`):

| Dataset / Service Method | RN Query (`NCLEX_RN`) | PN Query (`NCLEX_PN`) | Isolation Result |
|---|---|---|---|
| `listCourses(pathway)` | Strictly `pathway === "NCLEX_RN"` | Strictly `pathway === "NCLEX_PN"` | **PASS** |
| `listSubjects(pathway)` | Strictly `pathway === "NCLEX_RN"` | Strictly `pathway === "NCLEX_PN"` | **PASS** |
| `listStudyResources(pathway)` | Strictly `pathway === "NCLEX_RN"` | Strictly `pathway === "NCLEX_PN"` | **PASS** |
| `listQuestions(pathway)` | Strictly `pathway === "NCLEX_RN"` | Strictly `pathway === "NCLEX_PN"` | **PASS** |
| `listAttempts(pathway)` | Strictly `pathway === "NCLEX_RN"` | Strictly `pathway === "NCLEX_PN"` | **PASS** |
| `listFlashcardDecks(pathway)` | Strictly `pathway === "NCLEX_RN"` | Strictly `pathway === "NCLEX_PN"` | **PASS** |
| `listNotes(pathway)` | Strictly `pathway === "NCLEX_RN"` | Strictly `pathway === "NCLEX_PN"` | **PASS** |
| `listVideos(pathway)` | Strictly `pathway === "NCLEX_RN"` | Strictly `pathway === "NCLEX_PN"` | **PASS** |

---

## 2. Clinical Framework & Taxonomy Separation

- **NCLEX-RN (`CLINICAL_PATHWAY_PROFILES.NCLEX_RN`):** Preserves the 6-step NCSBN Clinical Judgment Measurement Model and RN 8-domain Client Needs (`MOC`, `SIC`, `HPM`, `PSI`, `BCC`, `PHA`, `RRP`, `PPT`).
- **NCLEX-PN (`CLINICAL_PATHWAY_PROFILES.NCLEX_PN`):** Preserves the 4-step Procedural Care framework and PN 8-domain Client Needs (`COC`, `SIC`, `HPM`, `PSI`, `BCC`, `PHT`, `RRP`, `PPA`).
- **Workspace Navigation:** Each pathway renders its own dedicated `PrepFordWorkspaceNav` scoped to `/dashboards/nclex-rn` or `/dashboards/nclex-pn` without repeatedly prompting learners to re-select a nursing programme.
- **No Umbrella Dashboard:** Zero combined RN/PN dashboards or mixed learner summaries exist.
