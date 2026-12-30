# PrepFord Phase N.5.1-S — N.5.1-R Test-Harness Review

**Phase:** N.5.1-S  
**Reviewed Branch:** `feature/phase-n51r-production-release-closure` (`363b9b9259a023872a7b6cb97c987428c6f4c2ec`)  
**Integration Decision:** **READY FOR INTEGRATION** (test-infrastructure files only, subject to release-closure authorization)

---

## 1. Image Readiness Review (`tests/qa/image-readiness.ts` & `tests/qa-image-readiness.test.ts`)

Verified against source:
- `auditPageImages()` filters visible images (`display !== "none"`, `visibility !== "hidden"`, `rect.width > 0 && rect.height > 0`), scrolls each into view (`scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" })`), waits up to `perImageTimeoutMs` (`8000`ms) for `load`/`error` when `!img.complete`, invokes `img.decode()` where supported (raced against `timeoutMs`), and attaches observed HTTP status from `imageHttpStatuses`.
- `evaluateImageReadiness()` requires `complete === true && naturalWidth > 0 && decodeOk === true && !timedOut`; genuinely broken or undecodable images still fail even with HTTP 200.
- `npx tsx --test tests/qa-image-readiness.test.ts` passed **3/3** (`D1-IMG-01`, `D1-IMG-02`, `D1-IMG-03`).

---

## 2. Navigation Retry Review (`tests/qa/public-matrix.spec.ts`)

Verified against source:
- Bounded to at most 1 retry (`for (let attempt = 0; attempt < 2; attempt++)`).
- Retries only when `/timeout/i.test(navMsg)` and `attempt < 1`; non-timeout errors fail immediately.
- Records `navigationRetries` and `navigationFailureHistory` separately in `MatrixCheckResult` and `.tmp-qa/public-matrix-results.json`, never hiding first-attempt failures.
- *Minor observation:* `public-matrix.spec.ts` logs JSON diagnostics rather than PNG screenshots (unlike `browser-qa.spec.ts`).

---

## 3. Reproduction of N.5.1-R Matrix Failures

Re-running `npm run qa:matrix` against `https://www.prepford.com` in Phase N.5.1-S yielded:
- **Total: 56 | Passed: 56 | Failed: 0 | Navigation Retries: 0**

This confirms the 18 failures in N.5.1-R's post-remediation run (3 `net::ERR_TIMED_OUT` + 15 cold-cache `/_next/image` timeouts) were **transient network / CDN cold-cache latency**, not application or test-harness defects.

---

## 4. Integration Guidance

- **Decision:** **READY FOR INTEGRATION** (scoped strictly to `tests/qa/image-readiness.ts`, `tests/qa-image-readiness.test.ts`, and `tests/qa/public-matrix.spec.ts`).
- Do **not** deploy `feature/phase-n51r-production-release-closure` as the application release; deploy `23bb413c252f3f47728207c8683182aaff05f1fd` (`origin/main`) first, and integrate test-harness files separately only with explicit authorization (excluding phase reports from runtime release commits).
