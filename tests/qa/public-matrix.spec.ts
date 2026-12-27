import { chromium, type Browser } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { detectBrowserExecutable } from "./qa-preflight";
import { auditPageImages, type ImageDiagnostic } from "./image-readiness";

const BASE_URL = (
  process.env.PREPFORD_QA_BASE_URL || "http://127.0.0.1:3000"
).replace(/\/+$/, "");

const MATRIX_ROUTES = [
  "/",
  "/nclex-rn",
  "/nclex-pn",
  "/study-guide",
  "/auth/login",
  "/dashboards/nclex-rn",
  "/dashboards/nclex-pn",
] as const;

const MATRIX_VIEWPORTS = [
  { name: "Mobile", width: 375, height: 812 },
  { name: "Tablet", width: 768, height: 1024 },
  { name: "Desktop", width: 1366, height: 768 },
  { name: "Wide Desktop", width: 1920, height: 1080 },
] as const;

const MATRIX_THEMES = ["light", "dark"] as const;

interface MatrixCheckResult {
  route: string;
  viewport: string;
  theme: "light" | "dark";
  status: "PASS" | "FAIL";
  httpStatus: number;
  overflowPx: number;
  brokenImages: number;
  brokenImageDetails: ImageDiagnostic[];
  navigationRetries: number;
  navigationFailureHistory: string[];
  legacyBrandHits: string[];
  pageErrors: string[];
  detail: string;
}

async function runPublicMatrix(): Promise<void> {
  const executablePath = detectBrowserExecutable();
  if (!executablePath) {
    console.error("No local Chrome/Edge/Chromium executable found.");
    process.exit(1);
  }

  console.log(
    `Running 56-check public browser matrix against ${BASE_URL} (${MATRIX_ROUTES.length} routes x ${MATRIX_VIEWPORTS.length} viewports x ${MATRIX_THEMES.length} themes)`
  );

  let browser: Browser | null = null;
  const results: MatrixCheckResult[] = [];

  try {
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ["--no-sandbox", "--disable-gpu"],
    });

    for (const vp of MATRIX_VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });

      for (const theme of MATRIX_THEMES) {
        for (const route of MATRIX_ROUTES) {
          const page = await context.newPage();
          const pageErrors: string[] = [];
          const server5xx: string[] = [];
          const imageHttpStatuses = new Map<string, number>();

          page.on("pageerror", (err) => pageErrors.push(err.message));
          page.on("response", (res) => {
            if (res.request().resourceType() === "image") {
              imageHttpStatuses.set(res.url(), res.status());
            }
            if (res.status() >= 500 && !res.url().endsWith("/favicon.ico")) {
              server5xx.push(`${res.status()} ${res.url()}`);
            }
          });

          let httpStatus = 0;
          let navigationRetries = 0;
          const navigationFailureHistory: string[] = [];
          try {
            let res = null;
            for (let attempt = 0; attempt < 2; attempt++) {
              try {
                res = await page.goto(`${BASE_URL}${route}`, {
                  waitUntil: "domcontentloaded",
                  timeout: 30000,
                });
                break;
              } catch (navErr) {
                const navMsg = navErr instanceof Error ? navErr.message : String(navErr);
                const isTimeout = /timeout/i.test(navMsg);
                navigationFailureHistory.push(`attempt ${attempt + 1}: ${navMsg}`);
                if (!isTimeout || attempt === 1) {
                  throw navErr;
                }
                navigationRetries += 1;
              }
            }
            httpStatus = res?.status() ?? 0;

            await page.evaluate((targetTheme) => {
              localStorage.setItem("theme", targetTheme);
              document.documentElement.classList.toggle("dark", targetTheme === "dark");
            }, theme);

            await page.waitForSelector("main, h1", { timeout: 15000 }).catch(() => {});
            const imageReport = await auditPageImages(page, imageHttpStatuses, 8000);
            await page.evaluate(
              () =>
                new Promise<void>((resolve) =>
                  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
                )
            );

            const audit = await page.evaluate(() => {
              const overflowPx = Math.max(
                0,
                document.documentElement.scrollWidth - window.innerWidth
              );

              const text = (document.body?.innerText || "").toLowerCase();
              const legacyBrandHits: string[] = [];
              if (/\bqlex\b/i.test(text)) legacyBrandHits.push("qlex");
              if (/\bquiznurse\b/i.test(text)) legacyBrandHits.push("quiznurse");
              if (/\bcastoline\b/i.test(text)) legacyBrandHits.push("castoline");

              const hasTitle = Boolean(document.title && document.title.trim().length > 0);
              const hasCanonical = Boolean(
                document.querySelector('link[rel="canonical"]')?.getAttribute("href")
              );
              return { overflowPx, legacyBrandHits, hasTitle, hasCanonical };
            });

            const brokenImagesCount = imageReport.brokenImages.length;
            const isPublicMarketing =
              !route.startsWith("/dashboards/") && !route.startsWith("/auth/");
            const ok =
              httpStatus >= 200 &&
              httpStatus < 400 &&
              server5xx.length === 0 &&
              pageErrors.length === 0 &&
              audit.overflowPx <= 2 &&
              brokenImagesCount === 0 &&
              audit.legacyBrandHits.length === 0 &&
              audit.hasTitle &&
              (!isPublicMarketing || audit.hasCanonical);

            const brokenSummary =
              brokenImagesCount > 0
                ? ` [${imageReport.brokenImages.map((b) => `${b.src} (http=${b.httpStatus}, complete=${b.complete}, w=${b.naturalWidth}, decode=${b.decodeOk})`).join("; ")}]`
                : "";
            const retryTag = navigationRetries > 0 ? `, navRetries=${navigationRetries}` : "";
            const detail = ok
              ? `HTTP ${httpStatus}, overflow=${audit.overflowPx}px, brokenImgs=0 (of ${imageReport.totalVisibleImages})${retryTag}, clean`
              : `HTTP=${httpStatus}, 5xx=${server5xx.length}, pageErrors=${pageErrors.length}, overflow=${audit.overflowPx}px, brokenImgs=${brokenImagesCount}${brokenSummary}, legacy=${audit.legacyBrandHits.join(",")}, canonical=${audit.hasCanonical}${retryTag}`;

            results.push({
              route,
              viewport: `${vp.name} (${vp.width}x${vp.height})`,
              theme,
              status: ok ? "PASS" : "FAIL",
              httpStatus,
              overflowPx: audit.overflowPx,
              brokenImages: brokenImagesCount,
              brokenImageDetails: imageReport.brokenImages,
              navigationRetries,
              navigationFailureHistory,
              legacyBrandHits: audit.legacyBrandHits,
              pageErrors,
              detail,
            });
            console.log(`[${ok ? "PASS" : "FAIL"}] ${route} | ${vp.name} | ${theme} — ${detail}`);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            results.push({
              route,
              viewport: `${vp.name} (${vp.width}x${vp.height})`,
              theme,
              status: "FAIL",
              httpStatus,
              overflowPx: -1,
              brokenImages: -1,
              brokenImageDetails: [],
              navigationRetries,
              navigationFailureHistory,
              legacyBrandHits: [],
              pageErrors: [msg],
              detail: msg,
            });
            console.log(`[FAIL] ${route} | ${vp.name} | ${theme} — ${msg}`);
          } finally {
            await page.close();
          }
        }
      }

      await context.close();
    }
  } finally {
    if (browser) await browser.close();
  }

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  console.log(`\n=== PUBLIC MATRIX SUMMARY ===`);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`);

  const outDir = path.join(process.cwd(), ".tmp-qa");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "public-matrix-results.json"),
    JSON.stringify({ baseUrl: BASE_URL, total: results.length, passed, failed, results }, null, 2)
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}

runPublicMatrix().catch((err) => {
  console.error("Public matrix runner failed:", err);
  process.exit(1);
});
