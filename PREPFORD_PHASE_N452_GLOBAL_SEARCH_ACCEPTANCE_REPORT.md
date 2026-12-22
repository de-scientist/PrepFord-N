# PREPFORD — PHASE N.4.5.2 GLOBAL SEARCH ACCEPTANCE REPORT

- **Scope:** Stage G — Live authenticated Global Search acceptance (result selection, route resolution, empty/no-results states, Escape dismissal, and pathway isolation).
- **Environment:** Local production build (`http://localhost:3097`).
- **Test Account Category:** RN Free, PN Free (RN Subscribed & PN Subscribed blocked).

## Exact Procedure
1. Authenticated as RN Free: opened Global Search, checked empty state, pressed `Escape`, searched `"zzzznonexistent999"`, searched `"Respiratory"`, and clicked `Open` on the first RN result (`Respiratory · 21 Questions · NCLEX RN`).
2. Authenticated as PN Free: opened Global Search, searched `"Pharmacology"`, clicked `Open` on `PN Pharmacology 2023 Exam-3`, tested `"zzzznonexistent999xyz"`, and pressed `Escape`.

## Expected Result
- Pathway-isolated search results, loading/empty/no-results states, Escape dismissal, and clicking an exam result navigates directly to that specific exam.

## Actual Result
- **Empty, No-Results & Escape States:** Passed in both RN Free and PN Free (`"No searches yet"`, `"0 result(s) · No Matches Found , Try Another Word ⚓"`, `Escape` closes modal).
- **RN Free Result Navigation:** Clicking `Open` on `Respiratory · 21 Questions · NCLEX RN` navigated to `/dashboards/nclex-rn/vista/assessment/standalone` (generic catalogue) instead of opening the specific exam. `GET /api/seek?fetchtype=history` logged HTTP `500`.
- **PN Free Result Navigation:** Clicking `Open` on `PN Pharmacology 2023 Exam-3` navigated directly to `/web/nclex-pn/vista/exam/generic?mode=Practice&identifier=f41fb219-8af7-450f-9911-c49f7933fb0a` (`Question 1 / 60`, HTTP `200`).
- **Cross-Pathway Leakage:** Both RN and PN searches returned mixed `NCLEX RN`, `NCLEX PN`, `RN Nursing Exams`, and `LPN Nursing Exams` results.

## Evidence
- RN resolved URL: `http://localhost:3097/dashboards/nclex-rn/vista/assessment/standalone`.
- PN resolved URL: `http://localhost:3097/web/nclex-pn/vista/exam/generic?mode=Practice&identifier=f41fb219-8af7-450f-9911-c49f7933fb0a`.

## Status
**PARTIALLY BLOCKED / DEFECTS OBSERVED** (PN direct exam navigation: Pass; RN result routed to generic catalogue; cross-pathway leakage & `/api/seek?fetchtype=history` `500` observed; Subscribed accounts blocked).

## Defect References
- `N452-DEF-12`: Global Search returns cross-pathway RN/PN/legacy results.
- `N452-DEF-13`: RN `Respiratory` result routed to generic `/standalone` catalogue instead of specific exam.
- `N452-DEF-14`: `GET /api/seek?fetchtype=history` returned HTTP `500` during RN search.

## Remediation
Documented for targeted `/api/seek` pathway filtering and `buildSeekHref` inspection.

## Outstanding Dependencies
Authorized RN/PN Subscribed accounts; backend `seek` pathway scoping & history endpoint fix.
