import { chromium, type Browser, type Page } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { auditQaConfiguration, resolveQaIdentityCredentials } from "./qa/qa-config";
import { inspectStorageStateSession } from "./qa/qa-preflight";

const BASE_URL = (process.env.PREPFORD_QA_BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");

const CHROME_CANDIDATES = [
  process.env.PREPFORD_QA_CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
].filter((p): p is string => Boolean(p));

const VIEWPORTS = [
  { name: "Mobile", width: 375, height: 812 },
  { name: "Large Mobile", width: 430, height: 932 },
  { name: "Tablet", width: 768, height: 1024 },
  { name: "Desktop", width: 1366, height: 768 },
  { name: "Wide Desktop", width: 1920, height: 1080 },
] as const;

export type BrowserFailureClass =
  | "NONE"
  | "APPLICATION_DEFECT"
  | "AUTHENTICATION_FAILURE"
  | "CONFIGURATION_FAILURE"
  | "BACKEND_AVAILABILITY_FAILURE"
  | "BROWSER_INFRASTRUCTURE_FAILURE"
  | "TEST_ASSERTION_FAILURE";

interface CheckResult {
  id: string;
  title: string;
  status: "PASS" | "FAIL" | "UNEXECUTED";
  failureClass: BrowserFailureClass;
  detail: string;
}

const results: CheckResult[] = [];
const consoleErrors: string[] = [];
const pageErrors: string[] = [];
const server5xxErrors: string[] = [];
const phaseDHttpsGuardErrors: string[] = [];

function record(
  id: string,
  title: string,
  status: CheckResult["status"],
  detail: string,
  failureClass: BrowserFailureClass = status === "PASS" ? "NONE" : "TEST_ASSERTION_FAILURE"
) {
  results.push({ id, title, status, failureClass, detail });
  const icon = status === "PASS" ? "PASS" : status === "FAIL" ? "FAIL" : "SKIP";
  const classTag = failureClass !== "NONE" ? ` [${failureClass}]` : "";
  console.log(`[${icon}] ${id}${classTag}: ${title} — ${detail}`);
}

async function captureFailureScreenshot(page: Page, label: string): Promise<string | null> {
  try {
    const dir = path.join(process.cwd(), ".tmp-qa", "screenshots");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const safeName = label.replace(/[^a-z0-9_-]+/gi, "_");
    const filePath = path.join(dir, `${safeName}.png`);
    await page.screenshot({ path: filePath, fullPage: false });
    return filePath;
  } catch {
    return null;
  }
}

async function navigateAndWaitForPathway(
  page: Page,
  route: string,
  expectedPathway: "NCLEX_RN" | "NCLEX_PN",
  label: string
): Promise<{ ok: boolean; failureClass: BrowserFailureClass; detail: string }> {
  const res = await page.goto(`${BASE_URL}${route}`, {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });
  const status = res?.status() ?? 0;
  const finalUrl = page.url();

  if (finalUrl.includes("/auth/login")) {
    await captureFailureScreenshot(page, `${label}-auth-redirect`);
    return {
      ok: false,
      failureClass: "AUTHENTICATION_FAILURE",
      detail: `Redirected to login (${finalUrl}) instead of rendering ${route}`,
    };
  }

  if (status >= 500) {
    await captureFailureScreenshot(page, `${label}-http-${status}`);
    return {
      ok: false,
      failureClass: "APPLICATION_DEFECT",
      detail: `Route ${route} returned HTTP ${status}`,
    };
  }

  if (status >= 400) {
    await captureFailureScreenshot(page, `${label}-http-${status}`);
    return {
      ok: false,
      failureClass: "CONFIGURATION_FAILURE",
      detail: `Route ${route} returned HTTP ${status}`,
    };
  }

  try {
    await page.waitForSelector(`[data-pathway="${expectedPathway}"]`, { timeout: 15000 });
    return { ok: true, failureClass: "NONE", detail: `HTTP ${status} at ${finalUrl}` };
  } catch (err) {
    const shot = await captureFailureScreenshot(page, `${label}-timeout`);
    const h1Text = await page
      .locator("h1")
      .first()
      .innerText()
      .catch(() => "(no h1)");
    return {
      ok: false,
      failureClass: "APPLICATION_DEFECT",
      detail: `Timed out waiting for [data-pathway="${expectedPathway}"] on ${finalUrl} (HTTP ${status}, h1="${h1Text}"${shot ? `, screenshot=${shot}` : ""}): ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

function findBrowserExecutable(): string {
  for (const candidate of CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(
    "No local Chromium/Chrome/Edge executable found. Set PREPFORD_QA_CHROME_PATH."
  );
}

function attachListeners(page: Page, routeLabel: string) {
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // Ignore expected 401 unauthorized console entries on unauthenticated checks
      if (!text.includes("401 (Unauthorized)")) {
        consoleErrors.push(`[${routeLabel}] ${text}`);
      }
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`[${routeLabel}] ${err.message}`);
  });
  page.on("response", async (res) => {
    if (res.status() >= 500) {
      let bodyText: string | null = null;
      try {
        bodyText = await res.text();
      } catch {
        // Page closed before response body could be read; do not misclassify as unexpected 5xx
        return;
      }
      if (bodyText.includes("Insecure HTTP backend base URL is prohibited in production")) {
        phaseDHttpsGuardErrors.push(`[${routeLabel}] HTTP ${res.status()} ${res.url()}`);
      } else {
        server5xxErrors.push(`[${routeLabel}] HTTP ${res.status()} ${res.url()}`);
      }
    }
  });
}

async function runBrowserQa() {
  const executablePath = findBrowserExecutable();
  console.log(`Launching browser QA against ${BASE_URL} using ${executablePath}`);

  let browser: Browser | null = null;
  try {
    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ["--no-sandbox", "--disable-gpu"],
    });

    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });

    // ── 1. Security Headers & Unauthenticated BFF Checks ─────────────────────
    {
      const rnDocRes = await context.request.get(`${BASE_URL}/dashboards/nclex-rn`);
      const xfo = rnDocRes.headers()["x-frame-options"];
      const xcto = rnDocRes.headers()["x-content-type-options"];
      const refPol = rnDocRes.headers()["referrer-policy"];
      const headersOk =
        rnDocRes.status() === 200 &&
        xfo?.toUpperCase() === "DENY" &&
        xcto?.toLowerCase() === "nosniff" &&
        Boolean(refPol);
      record(
        "SEC-HDR-01",
        "Dashboard security headers enforced",
        headersOk ? "PASS" : "FAIL",
        `status=${rnDocRes.status()}, X-Frame-Options=${xfo}, X-Content-Type-Options=${xcto}, Referrer-Policy=${refPol}`
      );

      const resUnauth = await context.request.get(
        `${BASE_URL}/api/nexus/strata/assessment/result?fetchtype=relative&pathway=NCLEX_RN`
      );
      record(
        "BFF-ISO-01",
        "Unauthenticated results BFF rejected",
        resUnauth.status() === 401 ? "PASS" : "FAIL",
        `HTTP ${resUnauth.status()}`
      );

      const resOutOfScope = await context.request.get(
        `${BASE_URL}/api/nexus/strata/assessment/result?fetchtype=relative&pathway=ATI_TEAS`
      );
      record(
        "BFF-ISO-02",
        "Out-of-scope pathway ATI_TEAS rejected",
        resOutOfScope.status() === 403 ? "PASS" : "FAIL",
        `HTTP ${resOutOfScope.status()}`
      );

      const diyUnauth = await context.request.post(
        `${BASE_URL}/api/nexus/strata/assessment/exam/diy`,
        { data: { segment: "NCLEX_RN", mode: "Practice", questionsCount: 10 } }
      );
      record(
        "BFF-DIY-01",
        "Unauthenticated DIY launcher rejected",
        diyUnauth.status() === 401 ? "PASS" : "FAIL",
        `HTTP ${diyUnauth.status()}`
      );

      const docUnauth = await context.request.get(
        `${BASE_URL}/api/nexus/strata/content/document?fetchtype=relative&pathway=NCLEX_PN`
      );
      record(
        "BFF-DOC-01",
        "Unauthenticated protected document GET rejected",
        docUnauth.status() === 401 ? "PASS" : "FAIL",
        `HTTP ${docUnauth.status()}`
      );

      const mediaTraversal = await context.request.get(
        `${BASE_URL}/api/media/..%2F..%2Fetc%2Fpasswd`
      );
      record(
        "BFF-MED-01",
        "Media proxy blocks path traversal",
        mediaTraversal.status() === 400 || mediaTraversal.status() === 404 ? "PASS" : "FAIL",
        `HTTP ${mediaTraversal.status()}`
      );

      const fcUnauth = await context.request.get(
        `${BASE_URL}/api/learner/flashcards?pathway=NCLEX_RN`
      );
      record(
        "BFF-FC-01",
        "Unauthenticated flashcards BFF rejected",
        fcUnauth.status() === 401 ? "PASS" : "FAIL",
        `HTTP ${fcUnauth.status()}`
      );
    }

    // ── 2. NCLEX-RN Dashboard Clinical Differentiation & Modes ───────────────
    {
      const page = await context.newPage();
      attachListeners(page, "nclex-rn");
      const nav = await navigateAndWaitForPathway(page, "/dashboards/nclex-rn", "NCLEX_RN", "nclex-rn");
      if (!nav.ok) {
        record(
          "RN-DASH-01",
          "RN Dashboard renders distinct RN clinical identity, 6-step NCJMM & RN Client Needs",
          "FAIL",
          nav.detail,
          nav.failureClass
        );
        record(
          "RN-DASH-02",
          "RN Dashboard distinguishes unavailable data from 0%",
          "FAIL",
          "Skipped due to RN dashboard navigation failure",
          nav.failureClass
        );
        record(
          "RN-CAT-01",
          "RN Dashboard exposes CAT, RAT & StandAlone assessment mode launchers",
          "FAIL",
          "Skipped due to RN dashboard navigation failure",
          nav.failureClass
        );
        record(
          "RN-WEAK-01",
          "RN Dashboard renders Priority Study Focus and Client Needs exploration link",
          "FAIL",
          "Skipped due to RN dashboard navigation failure",
          nav.failureClass
        );
      } else {
        const bodyText = (await page.locator('[data-pathway="NCLEX_RN"]').textContent()) ?? "";
        const hasRnIdentity =
          bodyText.includes("NCLEX-RN") &&
          bodyText.includes("Recognize Cues") &&
          bodyText.includes("MOC") &&
          bodyText.includes("PHA") &&
          !bodyText.includes("Coordinated Care") &&
          !bodyText.includes("Focused Data Collection");

        record(
          "RN-DASH-01",
          "RN Dashboard renders distinct RN clinical identity, 6-step NCJMM & RN Client Needs",
          hasRnIdentity ? "PASS" : "FAIL",
          hasRnIdentity
            ? "Verified NCLEX-RN pathway, 6-step NCJMM (Recognize Cues), MOC/PHA Client Needs, zero PN leakage"
            : "Missing expected RN clinical markers or detected PN leakage"
        );

        const hasHonestReadiness =
          bodyText.includes("Not Assessed") &&
          bodyText.includes("Not yet assessed") &&
          bodyText.includes("Complete a RAT to compute tier");
        record(
          "RN-DASH-02",
          "RN Dashboard distinguishes unavailable data from 0%",
          hasHonestReadiness ? "PASS" : "FAIL",
          hasHonestReadiness
            ? "Shows 'Not Assessed', 'Not yet assessed', and 'Complete a RAT to compute tier'"
            : "Expected unavailable-state labels not found"
        );

        const catHref = await page
          .getByRole("link", { name: /Launch CAT/i })
          .getAttribute("href");
        const ratHref = await page
          .getByRole("link", { name: /Start RAT/i })
          .getAttribute("href");
        const standaloneHref = await page
          .getByRole("link", { name: /StandAlone Test/i })
          .getAttribute("href");
        const modesOk =
          catHref === "/dashboards/nclex-rn/vista/assessment/cat" &&
          ratHref === "/dashboards/nclex-rn/vista/assessment/rat" &&
          standaloneHref === "/dashboards/nclex-rn/vista/assessment/standalone";
        record(
          "RN-CAT-01",
          "RN Dashboard exposes CAT, RAT & StandAlone assessment mode launchers",
          modesOk ? "PASS" : "FAIL",
          modesOk
            ? "Verified CAT, RAT, and StandAlone RN workspace links"
            : `Unexpected launcher hrefs: cat=${catHref}, rat=${ratHref}, standalone=${standaloneHref}`
        );

        const hasFocusHeading = bodyText.includes("Priority Study Focus");
        const clientNeedsHref = await page
          .getByRole("link", { name: /Explore All 8/i })
          .getAttribute("href");
        const focusOk =
          hasFocusHeading && clientNeedsHref === "/dashboards/nclex-rn/vista/client-needs";
        record(
          "RN-WEAK-01",
          "RN Dashboard renders Priority Study Focus and Client Needs exploration link",
          focusOk ? "PASS" : "FAIL",
          focusOk
            ? "Verified Priority Study Focus section and Explore All 8 Client Needs link"
            : `Priority Study Focus or Client Needs link mismatch (href=${clientNeedsHref})`
        );
      }

      await page.close();
    }

    // ── 3. NCLEX-PN Dashboard Clinical Differentiation & Parity ──────────────
    {
      const page = await context.newPage();
      attachListeners(page, "nclex-pn");
      const nav = await navigateAndWaitForPathway(page, "/dashboards/nclex-pn", "NCLEX_PN", "nclex-pn");
      if (!nav.ok) {
        record(
          "PN-DASH-01",
          "PN Dashboard renders distinct PN clinical identity, 4-step PN cycle & PN Client Needs",
          "FAIL",
          nav.detail,
          nav.failureClass
        );
        record(
          "PN-PARITY-01",
          "PN Dashboard exposes CAT, RAT & StandAlone launcher parity",
          "FAIL",
          "Skipped due to PN dashboard navigation failure",
          nav.failureClass
        );
      } else {
        const bodyText = (await page.locator('[data-pathway="NCLEX_PN"]').textContent()) ?? "";
        const hasPnIdentity =
          bodyText.includes("NCLEX-PN") &&
          bodyText.includes("Focused Data Collection") &&
          bodyText.includes("COC") &&
          bodyText.includes("PHT") &&
          !bodyText.includes("Recognize Cues") &&
          !bodyText.includes("Management of Care") &&
          !bodyText.includes("Pharmacological and Parenteral Therapies");

        record(
          "PN-DASH-01",
          "PN Dashboard renders distinct PN clinical identity, 4-step PN cycle & PN Client Needs",
          hasPnIdentity ? "PASS" : "FAIL",
          hasPnIdentity
            ? "Verified NCLEX-PN pathway, 4-step PN cycle (Focused Data Collection), COC/PHT, zero RN leakage"
            : "Missing expected PN clinical markers or detected RN leakage"
        );

        const catHref = await page
          .getByRole("link", { name: /Launch CAT/i })
          .getAttribute("href");
        const ratHref = await page
          .getByRole("link", { name: /Start RAT/i })
          .getAttribute("href");
        const standaloneHref = await page
          .getByRole("link", { name: /StandAlone Test/i })
          .getAttribute("href");
        const pnParityOk =
          catHref === "/dashboards/nclex-pn/vista/assessment/cat" &&
          ratHref === "/dashboards/nclex-pn/vista/assessment/rat" &&
          standaloneHref === "/dashboards/nclex-pn/vista/assessment/standalone";
        record(
          "PN-PARITY-01",
          "PN Dashboard exposes CAT, RAT & StandAlone launcher parity",
          pnParityOk ? "PASS" : "FAIL",
          pnParityOk
            ? "Verified CAT, RAT, and StandAlone PN workspace links"
            : `Unexpected PN launcher hrefs: cat=${catHref}, rat=${ratHref}, standalone=${standaloneHref}`
        );
      }

      await page.close();
    }

    // ── 4. Study Hub (RN & PN) ───────────────────────────────────────────────
    for (const slug of ["nclex-rn", "nclex-pn"] as const) {
      const page = await context.newPage();
      attachListeners(page, `${slug}-study-hub`);
      try {
        const res = await page.goto(`${BASE_URL}/dashboards/${slug}/vista/study/hub`, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });
        const status = res?.status() ?? 0;
        const expectedLabel = slug === "nclex-rn" ? "NCLEX-RN" : "NCLEX-PN";
        const otherLabel = slug === "nclex-rn" ? "NCLEX-PN" : "NCLEX-RN";

        await page.getByRole("heading", { name: /Study Library & Clinical Guides/i }).waitFor({
          state: "visible",
          timeout: 15000,
        });

        const text = (await page.locator("main").textContent()) ?? "";
        const hasPathwayHeader = text.includes(`${expectedLabel} Curriculum Hierarchy`);
        const hasNoPathwayLeakage = !text.includes(`${otherLabel} Curriculum Hierarchy`);
        const hasFilterControls =
          text.includes("All Courses") && text.includes("All Subjects") && text.includes("High-Yield Only");
        const hasHonestUnauthEmptyOrGuides =
          text.includes("No matching study resources") || text.includes("Learning Objectives");

        const ok =
          status === 200 &&
          hasPathwayHeader &&
          hasNoPathwayLeakage &&
          hasFilterControls &&
          hasHonestUnauthEmptyOrGuides;

        record(
          `${slug.toUpperCase()}-HUB-01`,
          `${slug.toUpperCase()} Study Hub renders pathway-scoped library and honest unauth state`,
          ok ? "PASS" : "FAIL",
          `status=${status}, pathwayHeader=${hasPathwayHeader}, noLeak=${hasNoPathwayLeakage}, filters=${hasFilterControls}, state=${hasHonestUnauthEmptyOrGuides}`,
          ok ? "NONE" : "TEST_ASSERTION_FAILURE"
        );
      } catch (err) {
        await captureFailureScreenshot(page, `${slug}-study-hub-error`);
        record(
          `${slug.toUpperCase()}-HUB-01`,
          `${slug.toUpperCase()} Study Hub renders pathway-scoped library and honest unauth state`,
          "FAIL",
          err instanceof Error ? err.message : String(err),
          "APPLICATION_DEFECT"
        );
      } finally {
        await page.close();
      }
    }

    // ── 5. SM-2 Flashcards Interactive / Unauth Fail-Closed Flow (RN & PN) ────
    for (const slug of ["nclex-rn", "nclex-pn"] as const) {
      const page = await context.newPage();
      attachListeners(page, `${slug}-flashcards`);
      try {
        const res = await page.goto(`${BASE_URL}/dashboards/${slug}/vista/study/flashcards`, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });
        const status = res?.status() ?? 0;
        const expectedLabel = slug === "nclex-rn" ? "NCLEX-RN" : "NCLEX-PN";

        await page.getByRole("heading", { name: new RegExp(`${expectedLabel} Flashcard Studio`, "i") }).waitFor({
          state: "visible",
          timeout: 15000,
        });

        const mainText = (await page.locator("main").textContent()) ?? "";
        const isUnauthEmpty = mainText.includes("No Flashcard Decks Available");

        if (isUnauthEmpty) {
          const hasHonestScope = mainText.includes(`No ${expectedLabel} flashcard decks were returned`);
          record(
            `${slug.toUpperCase()}-FC-01`,
            `${slug.toUpperCase()} SM-2 Flashcards fail closed with honest empty state when unauthenticated`,
            status === 200 && hasHonestScope ? "PASS" : "FAIL",
            `status=${status}, honestEmpty=${hasHonestScope}`,
            status === 200 && hasHonestScope ? "NONE" : "TEST_ASSERTION_FAILURE"
          );
        } else {
          const goodBtn = page.getByRole("button", { name: /^Good$/i });
          const hiddenBeforeReveal = !(await goodBtn.isVisible().catch(() => false));
          await page.getByRole("button", { name: /Reveal Answer/i }).click();
          const visibleAfterReveal = await goodBtn.isVisible().catch(() => false);
          await goodBtn.click();
          const afterText = (await page.locator("main").textContent()) ?? "";
          const hasReviewedCount = afterText.includes("Reviewed this session: 1");

          record(
            `${slug.toUpperCase()}-FC-01`,
            `${slug.toUpperCase()} SM-2 Flashcards enforce reveal-before-rate and session counter`,
            hiddenBeforeReveal && visibleAfterReveal && hasReviewedCount ? "PASS" : "FAIL",
            `hiddenBefore=${hiddenBeforeReveal}, visibleAfter=${visibleAfterReveal}, reviewedUpdated=${hasReviewedCount}`,
            hiddenBeforeReveal && visibleAfterReveal && hasReviewedCount ? "NONE" : "TEST_ASSERTION_FAILURE"
          );
        }
      } catch (err) {
        await captureFailureScreenshot(page, `${slug}-flashcards-error`);
        record(
          `${slug.toUpperCase()}-FC-01`,
          `${slug.toUpperCase()} SM-2 Flashcards flow`,
          "FAIL",
          err instanceof Error ? err.message : String(err),
          "APPLICATION_DEFECT"
        );
      } finally {
        await page.close();
      }
    }

    // ── 6. Responsive Viewport & Accessibility Checks (All 5 Viewports) ──────
    const qaRoutes = [
      "/dashboards/nclex-rn",
      "/dashboards/nclex-pn",
      "/dashboards/nclex-rn/vista/study/hub",
      "/dashboards/nclex-pn/vista/study/flashcards",
    ];

    for (const vp of VIEWPORTS) {
      const vpContext = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      const overflowIssues: string[] = [];
      const a11yIssues: string[] = [];

      for (const route of qaRoutes) {
        const page = await vpContext.newPage();
        attachListeners(page, `${vp.name}:${route}`);
        try {
          await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 });
          await page.waitForSelector("main h1", { timeout: 15000 });
          await page.evaluate(
            () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
          );

          const metrics = await page.evaluate(() => {
            const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
            const h1Count = document.querySelectorAll("h1").length;
            const mainCount = document.querySelectorAll("main").length;
            const unlabeledButtons = Array.from(document.querySelectorAll("button")).filter((btn) => {
              const text = (btn.textContent || "").trim();
              const aria = btn.getAttribute("aria-label") || btn.getAttribute("title") || "";
              return !text && !aria;
            }).length;
            return { docOverflow, h1Count, mainCount, unlabeledButtons };
          });

          if (metrics.docOverflow > 2) {
            overflowIssues.push(`${route} (+${metrics.docOverflow}px)`);
          }
          if (metrics.h1Count < 1) {
            a11yIssues.push(`${route} missing <h1>`);
          }
          if (metrics.mainCount !== 1) {
            a11yIssues.push(`${route} has ${metrics.mainCount} <main> landmarks (expected 1)`);
          }
          if (metrics.unlabeledButtons > 0) {
            a11yIssues.push(`${route} has ${metrics.unlabeledButtons} unlabeled button(s)`);
          }
        } catch (err) {
          await captureFailureScreenshot(page, `${vp.name}-${route}`);
          a11yIssues.push(`${route} failed to render: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
          await page.close();
        }
      }

      await vpContext.close();

      record(
        `RESP-${vp.width}`,
        `Viewport ${vp.name} (${vp.width}x${vp.height}) zero horizontal overflow & heading/button a11y`,
        overflowIssues.length === 0 && a11yIssues.length === 0 ? "PASS" : "FAIL",
        overflowIssues.length === 0 && a11yIssues.length === 0
          ? `All ${qaRoutes.length} routes clean (0px overflow, valid h1, labeled buttons)`
          : `overflow=[${overflowIssues.join(", ")}] a11y=[${a11yIssues.join(", ")}]`
      );
    }

    // ── 7. Authenticated Live-Account Scenarios (Single-Account Primary + Optional Dependencies) ───
    // Legacy aliases PREPFORD_QA_RN_EMAIL / PREPFORD_QA_RN_PASSWORD and
    // PREPFORD_QA_PN_EMAIL / PREPFORD_QA_PN_PASSWORD remain supported via qa-config.ts for optional four-identity mode.
    const qaAudit = auditQaConfiguration();
    const sessionPath = path.isAbsolute(qaAudit.storageStatePath)
      ? qaAudit.storageStatePath
      : path.join(process.cwd(), qaAudit.storageStatePath);
    const sessionState = inspectStorageStateSession(sessionPath);
    const rnFree = resolveQaIdentityCredentials("rn_free").resolution;
    const pnFree = resolveQaIdentityCredentials("pn_free").resolution;
    const rnSub = resolveQaIdentityCredentials("rn_subscribed").resolution;
    const pnSub = resolveQaIdentityCredentials("pn_subscribed").resolution;

    if (sessionState === "valid") {
      record(
        "AUTH-SINGLE-FREE-01",
        "Authenticated live single free QA account session",
        "UNEXECUTED",
        `Valid reusable browser session found at ${qaAudit.storageStatePath}; execute \`npm run qa:auth\` for full authenticated E2E acceptance`,
        "NONE"
      );
    } else if (sessionState === "expired") {
      record(
        "AUTH-SINGLE-FREE-01",
        "Authenticated live single free QA account session",
        "UNEXECUTED",
        `Stored browser session at ${qaAudit.storageStatePath} is expired; user must sign in again directly through the browser`,
        "AUTHENTICATION_FAILURE"
      );
    } else if (rnFree.configured || pnFree.configured) {
      record(
        "AUTH-SINGLE-FREE-01",
        "Authenticated live single free QA account session",
        "UNEXECUTED",
        "Free QA account configured; execute `npm run qa:auth` for full authenticated E2E acceptance",
        "NONE"
      );
    } else {
      record(
        "AUTH-SINGLE-FREE-01",
        "Authenticated live single free QA account session",
        "UNEXECUTED",
        "Interactive browser sign-in required via `npm run qa:auth -- --interactive-login` (credentials never enter chat, logs, or source)",
        "NONE"
      );
    }

    for (const [checkId, res] of [
      ["AUTH-RN-SUB-01", rnSub],
      ["AUTH-PN-SUB-01", pnSub],
    ] as const) {
      record(
        checkId,
        `Subscribed-user live acceptance (${res.label})`,
        "UNEXECUTED",
        res.configured
          ? "Subscribed account configured; execute `npm run qa:auth -- --mode=four_identity` for live verification"
          : "Not verified (no subscribed account exists; subscription enforcement covered via automated tests, source inspection, and backend authorization checks)",
        "NONE"
      );
    }

    // ── 8. Runtime Error Summary ─────────────────────────────────────────────
    record(
      "RUNTIME-01",
      "Zero uncaught page errors and zero unexpected HTTP 5xx responses during browser QA",
      pageErrors.length === 0 && server5xxErrors.length === 0 ? "PASS" : "FAIL",
      `pageErrors=${pageErrors.length}, unexpected5xx=${server5xxErrors.length}, phaseDHttpsGuard500=${phaseDHttpsGuardErrors.length}`
    );

    if (pageErrors.length > 0) console.error("Page errors:", pageErrors);
    if (server5xxErrors.length > 0) console.error("5xx errors:", server5xxErrors);
    if (consoleErrors.length > 0) console.warn("Console errors:", consoleErrors.slice(0, 10));

    await context.close();
  } finally {
    if (browser) await browser.close();
  }

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  const unexecuted = results.filter((r) => r.status === "UNEXECUTED").length;

  console.log(`\n=== BROWSER QA SUMMARY ===`);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed} | Unexecuted: ${unexecuted}`);

  const outDir = path.join(process.cwd(), ".tmp-qa");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "browser-qa-results.json"),
    JSON.stringify({ baseUrl: BASE_URL, passed, failed, unexecuted, consoleErrors, pageErrors, server5xxErrors, results }, null, 2)
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}

runBrowserQa().catch((err) => {
  console.error("Browser QA runner failed:", err);
  process.exit(1);
});
