# PREPFORD PHASE N.4.14 — BROWSER HARNESS REMEDIATION

**Phase:** N.4.14  
**Modified Test Files:**
- [`tests/browser-qa.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/browser-qa.spec.ts)
- [`tests/qa/public-matrix.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa/public-matrix.spec.ts)
- [`tests/qa/authenticated-acceptance.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa/authenticated-acceptance.spec.ts)
- [`package.json`](file:///C:/Users/gitau/Documents/PrepFord-N/package.json) (`qa:matrix` script)

---

## 1. Changes Implemented

### A. [`tests/browser-qa.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/browser-qa.spec.ts)
1. **RN/PN Dashboard Identity Checks (`RN-DASH-01`, `PN-DASH-01`):** Switched from `innerText()` to `textContent()` so CSS `uppercase` styling on clinical judgment steps does not cause false-negative case mismatches on `"Recognize Cues"` and `"Focused Data Collection"`.
2. **Study Hub Checks (`NCLEX-RN-HUB-01`, `NCLEX-PN-HUB-01`):** Replaced obsolete `[data-pathway]` wait with accessible heading wait (`getByRole("heading", { name: /Study Library & Clinical Guides/i })`), verified pathway-scoped curriculum header without cross-pathway leakage, filter controls, and honest unauthenticated empty state.
3. **Flashcards Checks (`NCLEX-RN-FC-01`, `NCLEX-PN-FC-01`):** Replaced obsolete `[data-pathway]` wait with accessible heading wait (`NCLEX-RN Flashcard Studio` / `NCLEX-PN Flashcard Studio`), verified fail-closed unauthenticated empty state (`No Flashcard Decks Available`), and preserved interactive reveal-before-rate verification when decks are present.
4. **Responsive Viewport Checks (`RESP-375`, `RESP-430`, `RESP-768`, `RESP-1366`, `RESP-1920`):** Replaced `[data-pathway]` wait with `main h1` readiness wait across all 4 `qaRoutes`.
5. **Failure Isolation & Classification:** Wrapped Sections 4, 5, and 6 in `try/catch/finally` with `captureFailureScreenshot(...)`, guaranteed `page.close()`, and assigned `CONFIGURATION_FAILURE` (instead of `TEST_ASSERTION_FAILURE`) to `UNEXECUTED` identity checks when QA env vars are missing.

### B. [`tests/qa/public-matrix.spec.ts`](file:///C:/Users/gitau/Documents/PrepFord-N/tests/qa/public-matrix.spec.ts)
1. Added viewport scroll-and-settle pass so below-the-fold `loading="lazy"` images are triggered and awaited before checking `img.complete && img.naturalWidth > 0`.
2. Excluded `/auth/*` routes from the public marketing `<link rel="canonical">` requirement (`!route.startsWith("/dashboards/") && !route.startsWith("/auth/")`).

---

## 2. Before vs. After Results (`http://127.0.0.1:3099`)

| Suite | Before Remediation | After Remediation |
|---|---|---|
| `npm run qa:browser` | Crashed at `NCLEX-RN-HUB-01` (Exit 1); `RN-DASH-01` & `PN-DASH-01` failed | **23 PASS, 0 FAIL, 4 UNEXECUTED** (Exit 0) |
| `npm run qa:matrix` | **29 PASS, 27 FAIL** (Exit 1) | **56 PASS, 0 FAIL** (Exit 0) |
