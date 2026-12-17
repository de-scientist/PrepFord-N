# PREPFORD-N — BOOTCAMP-INSPIRED PRODUCT RESEARCH

**Date:** 2026-12-17  
**Phase:** Phase Eight — Bootcamp-Inspired Product Experience  

---

## 1. Existing Functionality Worth Enhancing

1. **Pathway-Direct Onboarding (`Login` -> `Dashboard`):**
   - Already improved in Phase Two by removing the post-login `/pages/entrance` detour. Next enhancement: surface a lightweight "Next Recommended Action" card at the top of `FrontendDashboardHub` based on the learner's latest attempt count and readiness tier.
2. **Question Bank Discovery (`SeekModal` & `BackendLearningCatalogue`):**
   - Expose quick-filter chips for NCLEX Client Needs domains (`Management of Care`, `Pharmacological Therapies`, etc.) and exam modes (`Tutor`, `Practice`, `Exam`) directly from the dashboard Study & Prep section.
3. **Exam Review & Rationales Workflow:**
   - In `Review` and `Tutor` modes (where answer keys and rationales are server-authorized), add a "Review Missed Only" filter and "Send Question Concept to PrepFord AI" button (strictly disabled during active Exam Mode).
4. **Performance Insights (`AnalyticsCharts.tsx` & `ClientNeedsWorkspace`):**
   - Pair each Client Needs bar with a direct "Practice Weakest Domain" CTA linking to the relevant subject/assessment route.

---

## 2. New Frontend Capabilities (No New Backend Endpoints Required)

1. **Daily Study Goal Tracker (Client-Persisted + AI Action Compatible):**
   - Allow learners to set a daily question target (e.g., 25 / 50 / 75 questions/day) with a clean progress ring on `FrontendDashboardHub` computed from today's completed attempts.
2. **Exam Mode Readiness Checklist:**
   - Pre-flight modal before launching `Exam` mode reminding learners of the backend-enforced timer, 10-free-question limit (for free users), and Exam Mode rationale lock.
3. **Keyboard-First Exam Shortcuts:**
   - Optional `1-4` option selection and `N` / `P` navigation shortcuts in `generic/page.tsx` with a subtle `?` shortcut legend.
4. **Streak & Milestone Micro-Feedback:**
   - Non-intrusive study streak summary derived from persisted attempt timestamps.

---

## 3. Backend-Dependent Opportunities

1. **Native Checkout Initiation for `Subscribe` CTA:**
   - Currently `routes(1).json` has no learner-facing checkout initiation route; `Subscribe` relies on external/manual backend flow.
2. **Cross-Device Study Plan & Daily Goal Sync:**
   - Persisting study plans, daily targets, and spaced-repetition SM-2 flashcard intervals in CastoLine's backend rather than browser storage.
3. **CAT Adaptive Stopping & Passing-Probability Telemetry:**
   - Exposing IRT/ability confidence intervals from the .NET assessment engine for CAT Simulator reports.
4. **Unified Multi-Pathway Entitlements in `/api/castoline/system/user/list/current`:**
   - Returning explicit `entitledPathways` and `activeSubscriptions` in the session payload so login and sidebar validation require zero inference.

---

## 4. Features That Should Not Be Implemented

1. **Client-Authoritative Timers or Local Answer-Key Caching:**
   - Violates Exam Mode secrecy and server-authoritative timing.
2. **Full Offline Exam Mode:**
   - Would require caching protected question banks and client-side scoring, compromising item security and attempt-limit enforcement.
3. **Fabricated Readiness Scores or Mocked Checkout Success:**
   - Misleads learners about exam readiness and creates false subscription states.
4. **Copying Proprietary Competitor Assets or Copy:**
   - All UI, illustrations, rationales, and study guides must remain original PrepFord IP.
