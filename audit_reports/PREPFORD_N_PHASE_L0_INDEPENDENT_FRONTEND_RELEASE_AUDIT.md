# PrepFord-N Phase L.0 Independent Frontend Release Audit

## Decision

**FAIL — not ready for a production release as a complete, reliable assessment experience.**

The confirmed release blocker is the SATA (select-all-that-apply) unanswered-item validation bypass in `FrontendExamRunner`: a learner can advance from a SATA item with no selections, despite the question requiring an exact number of choices. The audited UI is currently backed by explicitly named frontend demo fixtures, so this audit does **not** claim that a live protected question bank or its answer keys were exposed. A production release also remains gated on proving that live exam items are scored authoritatively on the server and that answer keys are not delivered to the browser.

The audit found no evidence of unauthorized access to protected data: unauthenticated BFF reads returned 401, and the unsupported ATI_TEAS results request returned 403. This was a frontend release review, not a penetration test or a complete backend/security assessment.

## Audit basis and boundaries

- **Repository:** `de-scientist/PrepFord-N`
- **Branch / revision:** `main` / `90878a46402adbbed8461435107561bb3ffcb375` (`docs(prepford): preserve Phase K.4.1 documentation closure`)
- **Baseline:** PrepFord-N and PREform worktrees were clean at the start. Local `origin/main` and `upstream/main` refs equaled the checked-out revision. No fetch was performed, so remote state was not freshly verified.
- **Changes:** This report is the only intended repository change. No application code, dependency manifests, configuration, fixtures, or generated QA output were changed. No commits, pushes, or deployments were made.
- **Approach:** Source inspection, existing automated checks, browser route/viewport checks, and direct interaction with the simulated assessment flow.
- **Not covered:** Full axe/WCAG scan, assistive-technology testing, authenticated backend integrations, live payment/provider callbacks, production question-bank configuration, penetration testing, performance/load budgets, and cross-browser/device coverage.
- `.env.local` contents were not read or reproduced. The browser QA script was not run because it overwrites the pre-existing `.tmp-qa\browser-qa-results.json`; that output was preserved.

## Release findings

### F-01 — High — Confirmed: unanswered SATA items bypass selection-count validation

`handleNext` invokes SATA validation only when `selectedOptions.length > 0`; `handleSubmit` has the same guard. Consequently, an empty SATA answer is treated as exempt from the exact-count check. The browser reproduced this on the “Select the 3 priority RN actions” fixture: with zero selected options, **Next Question** advanced; with one selection it was blocked, exactly three were accepted, and four were blocked. No assessment was submitted.

This makes required-question behavior inconsistent and can let an unanswered item leave the current question. The submit handler also has the same empty-selection exemption; source inspection confirms the bypass, although final-question submission was not exercised in the browser.

**Evidence:** [`FrontendExamRunner.tsx`](<../src/components/assessments/FrontendExamRunner.tsx#L137>), [`FrontendExamRunner.tsx`](<../src/components/assessments/FrontendExamRunner.tsx#L157>), [`FrontendExamRunner.tsx`](<../src/components/assessments/FrontendExamRunner.tsx#L201>), and the SATA fixture in [`devFixtures.ts`](<../src/lib/frontend-data/devFixtures.ts#L383>).

**Required before release:** Validate SATA count regardless of whether the current selection is empty; provide a clear unanswered/required-selection message. Add a focused regression test for Next and Submit with zero selections, while preserving valid exact-count and over-count behavior.

### F-02 — High release gate — Live assessment answer-key boundary not verified

The inspected `FrontendExamRunner` receives question records with `correctOptionIds` and rationales and performs correctness evaluation in the browser. The currently active provider is explicitly `DevFixtureProvider (Phase K Frontend-Only)` and loads `DEV_QUESTIONS`; the inspected items are simulated fixtures. That is a known demo architecture, **not proof that production question content is exposed**.

The real/live provider, authenticated exam delivery, and server-side scoring path were not established in this audit. Shipping protected production questions through this client-side interface would expose answer data to the learner's browser and make client-reported scoring untrustworthy.

**Evidence:** [`FrontendExamRunner.tsx`](<../src/components/assessments/FrontendExamRunner.tsx#L36>), [`FrontendExamRunner.tsx`](<../src/components/assessments/FrontendExamRunner.tsx#L568>), [`devFixtureProvider.ts`](<../src/lib/frontend-data/devFixtureProvider.ts#L150>), and [`devFixtureProvider.ts`](<../src/lib/frontend-data/devFixtureProvider.ts#L64>).

**Required before a production exam release:** Demonstrate with the production provider and network responses that correct IDs/rationales are withheld until permitted, scoring is authoritative server-side, and results cannot be forged by editing client state. If the release is strictly a demo using clearly identified sample content, document and enforce that boundary.

### F-03 — Medium — Public pages lack the observed clickjacking/security headers

The public page responses tested did not include `X-Frame-Options` or a Content Security Policy with `frame-ancestors`; dashboard responses did include configured security headers. `next.config.ts` scopes its security header set to `/web/:path*` and `/dashboards/:path*`, leaving public/auth routes outside those matchers. This creates a weaker browser security baseline for those routes. No clickjacking exploit was attempted.

**Evidence:** [`next.config.ts`](<../next.config.ts#L106>); runtime response-header checks on public, dashboard, and login pages.

**Recommendation:** Apply a reviewed, compatible baseline to all applicable routes (including a deliberate CSP policy), then verify the effective production headers for public, auth, dashboard, API, and legacy routes. Avoid blindly applying a restrictive script policy without testing Next.js behavior.

### F-04 — Medium — Legacy exam renderer inserts HTML without visible sanitization

The case-based exam renderer passes `questionText`, case `description`, and `metaQuestionText` directly to `dangerouslySetInnerHTML`. The review did not establish the provenance or sanitization guarantees for these values. This is a trust-boundary risk, not a confirmed exploitable injection: no malicious payload was submitted, and the legacy route returned no exam data unauthenticated.

**Evidence:** [`caseBased.tsx`](<../src/app/web/(livexams)/partials/questiontypes/stencil/caseBased.tsx#L71>), [`caseBased.tsx`](<../src/app/web/(livexams)/partials/questiontypes/stencil/caseBased.tsx#L96>), and [`caseBased.tsx`](<../src/app/web/(livexams)/partials/questiontypes/stencil/caseBased.tsx#L107>).

**Required before serving untrusted/editor-managed HTML:** Establish and test a server-side allowlist sanitizer or replace HTML rendering with safe structured content. Verify every analogous legacy question renderer and the authoring/storage trust boundary.

### F-05 — Medium — Broad build-time environment inlining needs a client-safe allowlist

`next.config.ts` places many `SKEW_LINE_*` values in Next.js `env`, which makes listed values eligible for compile-time substitution into application bundles when referenced. The app key and backend base URL were excluded by source and tests; the config also includes an active backend identifier, debug flag, OAuth client ID, and numerous contact/developer values. Some may be intentionally public, but the complete client-safe classification and actual emitted bundle were not verified. No `.env.local` values were read.

**Evidence:** [`next.config.ts`](<../next.config.ts#L10>), [`next.config.ts`](<../next.config.ts#L16>), [`next.config.ts`](<../next.config.ts#L62>), and [`next.config.ts`](<../next.config.ts#L76>).

**Recommendation:** Keep server-only configuration out of `next.config.ts` `env`; explicitly allowlist values that are safe and necessary in browser code. Inspect built assets for sensitive values without printing or committing secrets.

### F-06 — Medium — Legacy exam URLs return an empty exam shell when unauthenticated

Direct unauthenticated visits to `/web/nclex-rn/vista/exam/classic` and the PN equivalent returned HTTP 200 but rendered an untitled exam with zero questions and no exam data, while protected subscription reads returned 401. This exposes no protected exam content in the observed session, but an empty 200 shell is misleading and produces avoidable unauthorized-request errors instead of a clear login/access state.

**Recommendation:** Confirm whether these legacy exam routes remain supported. If so, gate them at the route boundary and render a deliberate authentication/entitlement state; otherwise retire the routes consistently. Repeat the check with valid and invalid authenticated sessions.

### F-07 — Low — Public mobile-menu trigger omits expanded state

The mobile navigation opened and navigated successfully, but its trigger has an accessible label without an `aria-expanded` state. Screen-reader users therefore do not receive the menu's open/closed state from the trigger. This was a focused manual check; no full WCAG/axe evaluation was run.

**Evidence:** [`navbar/index.tsx`](<../src/app/(web)/includes/navbar/index.tsx#L316>).

### F-08 — Low — Public navigation uses a noncanonical teal

The shared public navigation uses `#0D9488` in multiple labels and controls, while the approved teal token is `#0F766E`. The global palette matches PREform, but this hard-coded public-nav color differs from it and creates a visual consistency gap.

**Evidence:** [`navbar/index.tsx`](<../src/app/(web)/includes/navbar/index.tsx#L103>), [`navbar/index.tsx`](<../src/app/(web)/includes/navbar/index.tsx#L281>), and [`globals.css`](<../src/app/globals.css>).

## Runtime and UX evidence

### Route and viewport matrix

Manually checked **25 route/viewport pairs**: `/`, RN and PN dashboards, and RN and PN StandAlone pages at widths **360, 390, 768, 1280, and 1440 px**. After hydration, each tested route returned 200, had one `<h1>` and one `<main>`, had no unlabeled buttons, and had no horizontal overflow (`scrollWidth` did not exceed `clientWidth`).

The public mobile menu opened, exposed the RN pathway link, and navigated. Theme toggling settled to the configured light/dark tokens. A mobile screenshot review of the RN landing page showed the branded hero and primary/secondary calls to action; this was a limited visual review, not a full-page visual regression suite.

### Other route and access observations

- `/robots.txt` and `/sitemap.xml` returned 200. Dashboard metadata was `noindex, nofollow`; robots rules disallow dashboard/auth/API/web routes.
- `/dashboards/ati-teas`, `/pages/exams/ati-teas`, `/admin`, and `/web/ati-teas` returned 404, consistent with the currently tested route boundary.
- Public RN/PN and login pages returned 200.
- Unauthenticated result, flashcard, and protected-document BFF reads returned 401. The unsupported ATI_TEAS results request returned 403.
- No local fixture assessment was submitted, avoiding assessment-result/localStorage writes.
- The CAT selector is described in source as a difficulty-stepping simulation, not an IRT engine. RAT thresholds and the inspected readiness aggregation are local logic; passing tests do not establish clinical validity or production psychometric behavior.
- The inspected demo data contains client-side answer IDs and rationales, and the provider identifies itself as frontend-only. This distinction is why F-02 is a production gate rather than a claim of live-bank compromise.

## Automated validation

| Check | Result |
|---|---|
| `npm test` | **Passed:** 102 passed, 0 failed |
| `npm run lint` | **Passed:** no ESLint warnings/errors; Next.js reports `next lint` is deprecated |
| `npx tsc --noEmit --incremental false` | **Passed:** exit code 0 |
| `npm run build` | **Passed:** production build compiled, lint/type checking completed, 461 static pages generated, and the command exited 0 |
| `npm run qa:browser` | **Not run:** would overwrite the existing `.tmp-qa\browser-qa-results.json`; manual integrated-browser checks used instead |

These checks do not replace authenticated integration tests, assistive technology coverage, security testing, or proof that the production assessment provider is active and safe.

## Release exit criteria

1. Fix and regression-test the zero-selection SATA bypass for both Next and Submit.
2. Verify live assessment delivery and server-authoritative scoring; prove production answer keys and rationales are not prematurely exposed.
3. Decide whether legacy exam URLs are supported and provide a correct auth/entitlement experience.
4. Apply and verify appropriate security headers across public and auth routes.
5. Establish safe HTML and configuration trust boundaries before serving live/editor-managed exam data.
6. Re-run production build, authenticated route checks, and an accessibility scan on the release candidate.

**Integrity statement:** The application was not modified as part of this audit. The only intended repository addition is this report; no commits, pushes, deployments, dependency changes, or assessment submissions were made.
