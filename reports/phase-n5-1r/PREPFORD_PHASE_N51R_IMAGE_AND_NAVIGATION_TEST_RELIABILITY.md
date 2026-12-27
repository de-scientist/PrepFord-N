# PrepFord Phase N.5.1-R — Image & Navigation Test Reliability

**Phase:** N.5.1-R  
**Status:** **REMEDIATED IN TEST HARNESS (`feature/phase-n51r-production-release-closure`)**

---

## 1. Original False-Positive Mechanism (Workstream D1)

In the original `tests/qa/public-matrix.spec.ts`:
1. The script scrolled `window.scrollTo(0, y)` in `window.innerHeight` steps with only `50ms` per step and immediately scrolled back to `(0, 0)`.
2. It waited at most `3000ms` for `img.complete` without scrolling individual lazy-loaded images into the viewport (`scrollIntoView`), without calling `img.decode()`, and without capturing the failing image `src` or HTTP status.
3. Consequently, cold-cache Next.js `/_next/image` requests on `/` and `/nclex-pn` frequently failed on the first (`light`) pass in a context and passed on the second (`dark`) pass once cached, without any diagnostic evidence distinguishing HTTP 200 vs network timeout vs decode failure.

---

## 2. Implemented Harness Improvement

Added [`tests/qa/image-readiness.ts`](../../tests/qa/image-readiness.ts), unit tests [`tests/qa-image-readiness.test.ts`](../../tests/qa-image-readiness.test.ts), and updated [`tests/qa/public-matrix.spec.ts`](../../tests/qa/public-matrix.spec.ts):

- **Viewport readiness:** Scrolls each visible `<img>` into the center of the viewport (`scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" })`).
- **Bounded load wait:** Waits up to `8000ms` per visible image for `load` or `error`.
- **Decode & dimension verification:** Verifies `img.complete === true`, `img.naturalWidth > 0`, and awaits `img.decode()` where supported.
- **Failure diagnostics:** Captures `src`, `loading`, `complete`, `naturalWidth`, `decodeOk`, `decodeError`, `timedOut`, and observed `httpStatus` from Playwright network responses.
- **Genuine failure preservation:** Unit tests (`D1-IMG-01`, `D1-IMG-02`, `D1-IMG-03`, 3/3 passed) prove that visible images with `naturalWidth === 0`, `decode()` rejection (even with `httpStatus: 200`), or timeout still fail acceptance.

---

## 3. Navigation Timeout Investigation (Workstream D2)

- In the baseline `qa:matrix` run, `/nclex-pn` and `/study-guide` loaded with HTTP 200 across all 8 viewport/theme combinations (0 timeouts).
- In the second `qa:matrix` run, live network latency to `https://www.prepford.com` caused 2 transient `domcontentloaded` timeouts that recovered cleanly via the new bounded retry (`navRetries=1`, retaining `navigationFailureHistory`), and 3 `net::ERR_TIMED_OUT` failures on `Tablet | dark` that exceeded both attempts and were honestly reported as `FAIL`.
