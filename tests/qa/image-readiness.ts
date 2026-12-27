/**
 * Reliable browser image-readiness and diagnostic capture helpers for QA matrix checks.
 *
 * Distinguishes lazy-loading/cold-cache timing from genuine broken or undecodable images:
 * 1. Scrolls each visible image into the viewport to trigger IntersectionObserver / loading="lazy".
 * 2. Waits for `complete === true` within a bounded per-image timeout.
 * 3. Calls `img.decode()` where supported to confirm browser image decoding.
 * 4. Verifies `complete === true` and `naturalWidth > 0`.
 * 5. Captures affected image URLs, readiness state, and any observed HTTP status on failure.
 */

import type { Page } from "playwright-core";

export interface ImageDiagnostic {
  src: string;
  alt: string;
  loading: string;
  complete: boolean;
  naturalWidth: number;
  naturalHeight: number;
  decodeOk: boolean;
  decodeError: string | null;
  timedOut: boolean;
  httpStatus: number | null;
}

export interface ImageReadinessReport {
  totalVisibleImages: number;
  readyImages: number;
  brokenImages: ImageDiagnostic[];
}

export interface PureImageEvalInput {
  src: string;
  alt?: string;
  loading?: string;
  visible: boolean;
  complete: boolean;
  naturalWidth: number;
  naturalHeight?: number;
  decodeOk: boolean;
  decodeError?: string | null;
  timedOut?: boolean;
  httpStatus?: number | null;
}

/**
 * Pure evaluator used by both browser audit aggregation and unit tests.
 * Preserves genuine failure detection: any visible image that is incomplete,
 * has naturalWidth === 0, or failed decode() is classified as broken.
 */
export function evaluateImageReadiness(
  items: readonly PureImageEvalInput[]
): ImageReadinessReport {
  const visibleItems = items.filter((item) => item.visible);
  const brokenImages: ImageDiagnostic[] = [];

  for (const item of visibleItems) {
    const isReady =
      item.complete === true &&
      item.naturalWidth > 0 &&
      item.decodeOk === true &&
      !item.timedOut;

    if (!isReady) {
      brokenImages.push({
        src: item.src || "(empty src)",
        alt: item.alt ?? "",
        loading: item.loading ?? "auto",
        complete: item.complete,
        naturalWidth: item.naturalWidth,
        naturalHeight: item.naturalHeight ?? 0,
        decodeOk: item.decodeOk,
        decodeError: item.decodeError ?? null,
        timedOut: Boolean(item.timedOut),
        httpStatus: item.httpStatus ?? null,
      });
    }
  }

  return {
    totalVisibleImages: visibleItems.length,
    readyImages: visibleItems.length - brokenImages.length,
    brokenImages,
  };
}

/**
 * Runs inside Playwright against a live Page:
 * - Brings lazy-loaded images into the viewport
 * - Waits up to `perImageTimeoutMs` for network load
 * - Verifies `complete === true`, `naturalWidth > 0`, and `img.decode()`
 * - Attaches any observed HTTP status from `imageHttpStatuses`
 */
export async function auditPageImages(
  page: Page,
  imageHttpStatuses: Map<string, number>,
  perImageTimeoutMs = 8000
): Promise<ImageReadinessReport> {
  const rawItems = await page.evaluate(async (timeoutMs) => {
    const imgs = Array.from(document.querySelectorAll("img"));
    const results: Array<{
      src: string;
      alt: string;
      loading: string;
      visible: boolean;
      complete: boolean;
      naturalWidth: number;
      naturalHeight: number;
      decodeOk: boolean;
      decodeError: string | null;
      timedOut: boolean;
    }> = [];

    for (const img of imgs) {
      const style = window.getComputedStyle(img);
      const rect = img.getBoundingClientRect();
      const visible =
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0;
      if (!visible) {
        results.push({
          src: img.currentSrc || img.getAttribute("src") || "",
          alt: img.alt || "",
          loading: img.loading || "auto",
          visible: false,
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          decodeOk: true,
          decodeError: null,
          timedOut: false,
        });
        continue;
      }

      // Bring lazy-loaded image into the viewport so IntersectionObserver / browser loader triggers
      img.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      await new Promise((r) => setTimeout(r, 80));

      let timedOut = false;
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(() => {
            timedOut = true;
            resolve();
          }, timeoutMs);
          img.addEventListener(
            "load",
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true }
          );
          img.addEventListener(
            "error",
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true }
          );
        });
      }

      let decodeOk = img.complete && img.naturalWidth > 0;
      let decodeError: string | null = null;

      if (img.complete && img.naturalWidth > 0 && typeof img.decode === "function") {
        try {
          await Promise.race([
            img.decode(),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error("img.decode() timed out")), timeoutMs)
            ),
          ]);
          decodeOk = true;
        } catch (err) {
          decodeOk = false;
          decodeError = err instanceof Error ? err.message : String(err);
        }
      } else if (!img.complete || img.naturalWidth === 0) {
        decodeOk = false;
        decodeError = timedOut
          ? `Image did not complete loading within ${timeoutMs}ms`
          : "Image failed to load (naturalWidth === 0)";
      }

      results.push({
        src: img.currentSrc || img.getAttribute("src") || "",
        alt: img.alt || "",
        loading: img.loading || "auto",
        visible: true,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        decodeOk,
        decodeError,
        timedOut,
      });
    }

    window.scrollTo(0, 0);
    return results;
  }, perImageTimeoutMs);

  const enriched: PureImageEvalInput[] = rawItems.map((item) => {
    const httpStatus = item.src ? (imageHttpStatuses.get(item.src) ?? null) : null;
    return {
      ...item,
      httpStatus,
    };
  });

  return evaluateImageReadiness(enriched);
}
