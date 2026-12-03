# PREPFORD NCLEX — PHASE K.2
# End-to-End Learner Journey Report

**Date:** 2026-12-03
**Product Brand:** PrepFord NCLEX
**Repository:** `C:\Users\gitau\Documents\PrepFord-N`
**Baseline Commit:** `main` @ `a60736af0f98b059d774056c0987809ed59d8dca` (0 staged files; `PREform` untouched @ `c84bb734a7a70a7bf5406f70fbabafa3c255ebde`)

---

## 1. Executive Summary

A first-time nursing candidate can enter **PrepFord NCLEX** from the public landing page, clearly distinguish between **NCLEX-RN** and **NCLEX-PN**, explore pathway-specific subjects and assessments, enter via the Development Mode simulated learner preview (or inspect the authentication forms with validation), complete CAT/RAT/StandAlone assessments, use all Study Studio tools, review analytics and Client Needs mastery, and manage their profile, security sessions, subscription previews, notifications, and support requests—with **zero HTTP 401/500 errors**, **zero console errors**, **zero uncaught page errors**, and **zero live backend calls**.

---

## 2. Public Entry Acceptance (`/`, `/nclex-rn`, `/nclex-pn`)

| Criterion | Status | Verified Evidence |
|---|---|---|
| Consistent PrepFord NCLEX branding & approved logo | **PASS** | `/prepford-logo.png` renders cleanly in header and footer (`44x44`); zero broken brand assets. |
| Clear RN vs PN differentiation | **PASS** | Hero CTAs, pathway cards, and GEO/AEO FAQs clearly separate NCLEX-RN (BSN/ADN, 6-step NCJMM) and NCLEX-PN (LPN/LVN, 4-step PN cycle). |
| No unrelated programmes or "All Nursing Programs" selector | **PASS** | Zero non-NCLEX selectors; `/pages/entrance` redirects to `/#nursing-pathways`; Admin Dashboard remains removed. |
| Public navigation, footer links, & CTAs | **PASS** | Dropdowns (`NCLEX Pathways`, `More`) work; public footer aligned to canonical `/pages/subscriptions` and includes PN parity links (`DEF-K2-07`). |
| Public `/nclex-rn` & `/nclex-pn` -> Dashboard CTAs | **PASS** | Remediated `DEF-K2-04`: clicking `Go to RN Learner Dashboard` / `Go to PN Learner Dashboard` signs into the matching simulated pathway role and routes cleanly to `/dashboards/nclex-rn` or `/dashboards/nclex-pn` (verified via Playwright). |
| Public pathway catalogues & plans in frontend-only mode | **PASS** | Remediated `DEF-K2-04`: `BackendLearningCatalogue` and `SubscriptionItem` render Dev Mode pathway previews from `getFrontendDataService()` when `isSimulated === true`, eliminating live BFF HTTP 500s. |

---

## 3. Authentication Interface Acceptance (`/auth/login`, `/auth/register`)

| Criterion | Status | Verified Evidence |
|---|---|---|
| Login & Register form validation | **PASS** | Empty and malformed submissions surface inline accessible validation errors (email format, password length, full name, ToS checkbox). |
| Simulated vs real authentication distinction | **PASS** | `DevAuthQuickPanel` explicitly labels Development Mode simulated preview ("Backend authentication is paused... not production authentication") on **both** `/auth/login` and `/auth/register` (`DEF-K2-01`). |
| Instant render without BFF stall | **PASS** | Remediated `DEF-K2-01`: skipped `session.check()` BFF polling when `isSimulated === true`, eliminating `"Checking your clinical session..."` delay and 401 errors. |
| Pathway preservation & sign-out return | **PASS** | Selecting `Preview NCLEX-RN Learner` routes to `/dashboards/nclex-rn`; `Preview NCLEX-PN Learner` routes to `/dashboards/nclex-pn`; workspace `Sign out` returns to `/auth/login`. |

---

## 4. Document Titles & Workspace Navigation

- **Title Deduplication (`DEF-K2-03`):** Fixed double-prefixed titles across auth, RN, and PN layouts. Verified rendered `<title>` values:
  - `/auth/login`: `PrepFord NCLEX | Candidate Sign In`
  - `/dashboards/nclex-rn`: `PrepFord NCLEX | NCLEX-RN Dashboard`
  - `/dashboards/nclex-pn`: `PrepFord NCLEX | NCLEX-PN Dashboard`
- **Unified Workspace Chrome (`DEF-K2-02`):** Removed redundant legacy `<Navbar />`, `<LeftSidebar />`, and `<RightSidebar />` from RN and PN dashboard layouts, eliminating duplicate headers, pointer-event click interception over Study Library cards, and legacy `strataService` HTTP 500 errors.

---

## 5. Verdict for End-to-End Learner Journey

**PASS** (with backend authentication, live payments, and durable server persistence explicitly disclosed as paused/simulated per Phase K.2 scope).
