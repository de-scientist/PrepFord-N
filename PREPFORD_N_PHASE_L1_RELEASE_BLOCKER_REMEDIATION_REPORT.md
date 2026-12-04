# PrepFord-N Phase L.1 Release-Blocker Remediation Report

## Decision

Remediation is implemented for F-01 and F-03 through F-08. F-02 remains explicitly deferred and is still a production-release gate: the live assessment provider, answer-key delivery boundary, and authoritative scoring path were not verified. This report is not production-release approval.

## Scope and safeguards

- Repository baseline: `main` at `90878a46402adbbed8461435107561bb3ffcb375`.
- Scope was limited to the approved frontend findings. No backend integration, deployment, staging, commit, or PREform changes were made.
- `.env.local` values were not read or reproduced. The browser QA script was not run, preserving `.tmp-qa\browser-qa-results.json`.
- The existing Phase L.0 report remains at [`audit_reports/PREPFORD_N_PHASE_L0_INDEPENDENT_FRONTEND_RELEASE_AUDIT.md`](audit_reports/PREPFORD_N_PHASE_L0_INDEPENDENT_FRONTEND_RELEASE_AUDIT.md).

## Findings

### F-01 — Resolved: SATA validation on Next and Submit

`FrontendExamRunner` validates exact-count SATA answers even when none are selected. Submit scans the full question sequence and returns to the first invalid SATA response. Open-ended SATA items with no exact count remain unconstrained.

Regression tests cover empty, under-, exact-, and over-selection, the first invalid response, and the RN/PN fixture counts. In a production-mode browser run, RN zero- and one-selection Next attempts were blocked, exactly three selections advanced, an attempted fourth selection was refused, answers persisted when revisiting the question, and correctness was not revealed in Assessment Mode. Submitting from the last question with the first SATA unanswered returned to that SATA item with an alert; no attempt was completed. PN zero selections were blocked and the required two selections advanced.

### F-02 — Deferred: live answer-key boundary

The active live provider, production question delivery, and server-authoritative scoring were outside the authorized scope and remain unverified. Do not serve protected production exam content through the frontend fixture scoring flow until this gate is independently closed.

### F-03 — Resolved: security headers

`next.config.ts` applies `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, and the configured Referrer-Policy globally. The CSP deliberately does not add a restrictive script policy.

Production-mode responses returned HTTP 200 with all four headers on `/`, `/auth/login`, `/dashboards/nclex-rn`, both RN/PN legacy classic exam routes, and `/api/system/backends`.

### F-04 — Resolved: legacy exam HTML sanitization

Added a shared DOMPurify allowlist sanitizer and applied it to 46 legacy exam HTML sinks across 21 partial files, including question/case content and toolbar answers. Tests verify safe educational formatting is retained while scripts, event handlers, unsafe URL schemes, and embedded executable elements are removed; malformed and empty input are handled safely.

The sanitizer dependency is constrained to `isomorphic-dompurify ~2.25.0` (`jsdom 26.1.0`), preserving the Node 18 baseline. No pre-existing locked package versions changed.

### F-05 — Resolved at the Next.js build-time inlining boundary

`next.config.ts` now exposes only seven explicitly approved browser-safe values: app version, domain, canonical link, support email, developer name, active backend selector, and Google OAuth client ID. A regression test asserts the exact key allowlist.

The production client-bundle scan covered 622 JavaScript files. Identifiers for the app key, app secret, auth key, and backend URLs were absent. Debug/system/developer-email identifiers remain in emitted chunks; only identifiers were searched, no configuration values were inspected, and those keys are not in the Next.js `env` allowlist. `.env.local` was not read.

### F-06 — Resolved: legacy RN/PN unavailable state

Both classic exam pages wait while access is checked and render a labelled unavailable/no-questions state, sign-in link, and pathway dashboard link when exam data or questions are absent; unauthorized errors are also recognized. Production-mode browser checks confirmed the unavailable state and links on both RN and PN routes. The existing legacy navigation chrome remains around the state; the page no longer presents only an unexplained empty question area.

### F-07 — Resolved: mobile-menu accessibility

The mobile trigger exposes `aria-expanded` and `aria-controls`; the drawer is a labelled navigation landmark. At a 390px viewport, opening the menu set expanded state, Escape closed it, and focus returned to the trigger.

### F-08 — Resolved: public navigation color token

Replaced the hard-coded teal values with the centralized `text-teal` token. Production browser inspection confirmed the brand label uses that class and resolves to the configured light-theme color `rgb(15, 118, 110)`.

## Validation

| Check | Result |
|---|---|
| Focused Phase L.1 regression tests | Passed: 10/10 |
| `npm test` | Passed: 112/112 |
| `npm run lint` | Passed: no ESLint warnings or errors |
| `npx tsc --noEmit` | Passed |
| Production build | Passed with Next.js `NEXT_FONT_GOOGLE_MOCKED_RESPONSES`; compiled successfully and generated all 461 static pages |
| Unmocked production build | Blocked by repeated `next/font/google` fetch `ETIMEDOUT` errors for the existing Outfit font. The validation-only mock file was removed and no application font configuration was changed. |
| Production route/header checks | Passed on a dedicated local port for public, auth, dashboard, RN/PN legacy exam, and API routes |
| Browser checks | SATA RN/PN, legacy unavailable states, mobile-menu Escape/focus, and teal token checked against the built app. No assessment was completed or submitted. |
| `npm run qa:browser` | Not run to preserve its existing results file |

Port 3000 was occupied by another local app; observations from that port were discarded. Final production checks used a dedicated port (4173), and that server was stopped afterward.

`npm audit --omit=dev` reports 19 production dependency advisories (2 critical, 14 high, 3 moderate). The sanitizer packages are not among the reported vulnerable packages, and no broad dependency upgrades were made because they are outside this remediation scope.

## Final state

The worktree remains unstaged and uncommitted on `main`; no deployment occurred. PREform remains clean at `c84bb734a7a70a7bf5406f70fbabafa3c255ebde`. An unrelated change to `public/logo/logo.png` appeared during this task; it was not made, inspected, or reverted and is left for its owner to review.
