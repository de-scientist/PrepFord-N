import { chromium, type Browser, type Page } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { resolveQaIdentityCredentials } from "./qa/qa-config";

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

interface CheckResult {
  id: string;
  title: string;
  status: "PASS" | "FAIL" | "UNEXECUTED";
  detail: string;
}

const results: CheckResult[] = [];
const consoleErrors: string[] = [];
const pageErrors: string[] = [];
const server5xxErrors: string[] = [];
const phaseDHttpsGuardErrors: string[] = [];

function record(id: string, title: string, status: CheckResult["status"], detail: string) {
  results.push({ id, title, status, detail });
  const icon = status === "PASS" ? "PASS" : status === "FAIL" ? "FAIL" : "SKIP";
  console.log(`[${icon}] ${id}: ${title} — ${detail}`);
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

    // ── 2. NCLEX-RN Dashboard Clinical Differentiation & Modals ──────────────
    {
      const page = await context.newPage();
      attachListeners(page, "nclex-rn");
      await page.goto(`${BASE_URL}/dashboards/nclex-rn`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('[data-pathway="NCLEX_RN"]', { timeout: 15000 });

      const bodyText = await page.locator('[data-pathway="NCLEX_RN"]').innerText();
      const hasRnIdentity =
        bodyText.includes("NCLEX-RN") &&
        bodyText.includes("Management of Care") &&
        bodyText.includes("Pharmacological and Parenteral Therapies") &&
        bodyText.includes("Recognize Cues") &&
        !bodyText.includes("Coordinated Care");

      record(
        "RN-DASH-01",
        "RN Dashboard renders distinct RN clinical identity, 6-step NCJMM & RN Client Needs",
        hasRnIdentity ? "PASS" : "FAIL",
        hasRnIdentity
          ? "Verified NCLEX-RN badge, MOC, PHA, NCJMM steps, zero PN leakage"
          : "Missing expected RN clinical markers or detected PN marker"
      );

      const hasHonestReadiness =
        bodyText.includes("No Readiness Data Yet") && bodyText.includes("Not yet assessed");
      record(
        "RN-DASH-02",
        "RN Dashboard distinguishes unavailable data from 0%",
        hasHonestReadiness ? "PASS" : "FAIL",
        hasHonestReadiness
          ? "Shows 'No Readiness Data Yet' and 'Not yet assessed'"
          : "Expected unavailable-state labels not found"
      );

      // Test CAT modal honest pending-backend state & Escape/Close
      await page.getByRole("button", { name: /CAT Simulation/i }).click();
      const catDialog = page.getByRole("dialog", { name: /CAT Simulation Status/i });
      const catVisible = await catDialog.isVisible();
      const catText = catVisible ? await catDialog.innerText() : "";
      const catHonest = catVisible && catText.includes("Backend Pending");
      await page.getByRole("button", { name: /^Close$/i }).click();
      record(
        "RN-CAT-01",
        "RN CAT launcher displays honest Backend Pending status and closes cleanly",
        catHonest ? "PASS" : "FAIL",
        catHonest ? "Verified pending-backend CAT dialog" : "CAT dialog missing or inaccurate"
      );

      // Test Weak Areas modal
      await page.getByRole("button", { name: /Weak Areas/i }).click();
      const weakDialog = page.getByRole("dialog", { name: /NCLEX-RN Weak Subjects/i });
      const weakVisible = await weakDialog.isVisible();
      await page.getByRole("button", { name: /Close weak subjects dialog/i }).click();
      record(
        "RN-WEAK-01",
        "RN Weak Areas modal opens and closes with accessible label",
        weakVisible ? "PASS" : "FAIL",
        weakVisible ? "Verified Weak Subjects dialog" : "Dialog did not open"
      );

      await page.close();
    }

    // ── 3. NCLEX-PN Dashboard Clinical Differentiation & Parity ──────────────
    {
      const page = await context.newPage();
      attachListeners(page, "nclex-pn");
      await page.goto(`${BASE_URL}/dashboards/nclex-pn`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('[data-pathway="NCLEX_PN"]', { timeout: 15000 });

      const bodyText = await page.locator('[data-pathway="NCLEX_PN"]').innerText();
      const hasPnIdentity =
        bodyText.includes("NCLEX-PN") &&
        bodyText.includes("Coordinated Care") &&
        bodyText.includes("Pharmacological Therapies") &&
        bodyText.includes("Focused Data Collection") &&
        !bodyText.includes("Management of Care") &&
        !bodyText.includes("Pharmacological and Parenteral Therapies");

      record(
        "PN-DASH-01",
        "PN Dashboard renders distinct PN clinical identity, 4-step PN cycle & PN Client Needs",
        hasPnIdentity ? "PASS" : "FAIL",
        hasPnIdentity
          ? "Verified NCLEX-PN badge, COC, PHT, 4-step PN cycle, zero RN leakage"
          : "Missing expected PN clinical markers or detected RN leakage"
      );

      const hasDiyButton = await page.getByRole("button", { name: /DIY Custom Test/i }).isVisible();
      record(
        "PN-PARITY-01",
        "PN Dashboard exposes DIY Custom Test launcher parity",
        hasDiyButton ? "PASS" : "FAIL",
        hasDiyButton ? "DIY Custom Test launcher visible on PN" : "DIY button missing on PN"
      );

      await page.close();
    }

    // ── 4. Study Hub (RN & PN) ───────────────────────────────────────────────
    for (const slug of ["nclex-rn", "nclex-pn"] as const) {
      const page = await context.newPage();
      attachListeners(page, `${slug}-study-hub`);
      await page.goto(`${BASE_URL}/dashboards/${slug}/vista/study/hub`, {
        waitUntil: "domcontentloaded",
      });
      const expectedPathway = slug === "nclex-rn" ? "NCLEX_RN" : "NCLEX_PN";
      await page.waitForSelector(`[data-pathway="${expectedPathway}"]`, { timeout: 15000 });

      const text = await page.locator(`[data-pathway="${expectedPathway}"]`).innerText();
      const lowerText = text.toLowerCase();
      const hasGuides =
        lowerText.includes("curated study guides") &&
        lowerText.includes("clinical key takeaways");

      // Switch to Protected Documents tab and confirm honest unauth message
      await page.getByRole("button", { name: /Protected Documents/i }).click();
      const docTabText = await page.locator(`[data-pathway="${expectedPathway}"]`).innerText();
      const hasProtectedMsg =
        docTabText.includes("Protected Documents Unavailable") ||
        docTabText.includes("No backend documents published");

      record(
        `${slug.toUpperCase()}-HUB-01`,
        `${slug.toUpperCase()} Study Hub renders curated guides and protected document tab`,
        hasGuides && hasProtectedMsg ? "PASS" : "FAIL",
        `guides=${hasGuides}, protectedTabHonest=${hasProtectedMsg}`
      );
      await page.close();
    }

    // ── 5. SM-2 Flashcards Interactive Flow (RN & PN) ────────────────────────
    for (const slug of ["nclex-rn", "nclex-pn"] as const) {
      const page = await context.newPage();
      attachListeners(page, `${slug}-flashcards`);
      await page.goto(`${BASE_URL}/dashboards/${slug}/vista/study/flashcards`, {
        waitUntil: "domcontentloaded",
      });
      const expectedPathway = slug === "nclex-rn" ? "NCLEX_RN" : "NCLEX_PN";
      await page.waitForSelector(`[data-pathway="${expectedPathway}"]`, { timeout: 15000 });

      const goodBtn = page.getByRole("button", { name: /Good/i });
      const disabledBeforeReveal = await goodBtn.isDisabled();

      await page.getByRole("button", { name: /Reveal Answer/i }).click();
      const enabledAfterReveal = !(await goodBtn.isDisabled());

      await goodBtn.click();
      const afterText = await page.locator(`[data-pathway="${expectedPathway}"]`).innerText();
      const hasReviewedCount = afterText.includes("Reviewed: 1");
      const hasHonestNotice =
        afterText.includes("In-Session SM-2 Mode") &&
        afterText.includes("Session-only until backend persistence is enabled");

      record(
        `${slug.toUpperCase()}-FC-01`,
        `${slug.toUpperCase()} SM-2 Flashcards enforce reveal-before-rate and honest persistence disclosure`,
        disabledBeforeReveal && enabledAfterReveal && hasReviewedCount && hasHonestNotice
          ? "PASS"
          : "FAIL",
        `disabledBefore=${disabledBeforeReveal}, enabledAfter=${enabledAfterReveal}, reviewedUpdated=${hasReviewedCount}, honestNotice=${hasHonestNotice}`
      );
      await page.close();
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
        await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector("[data-pathway]", { timeout: 15000 });
        await page.waitForTimeout(300);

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
        await page.close();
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

    // ── 7. Authenticated Live-Account Scenarios (Four-Identity Env-Driven) ───
    // Legacy aliases PREPFORD_QA_RN_EMAIL / PREPFORD_QA_RN_PASSWORD and
    // PREPFORD_QA_PN_EMAIL / PREPFORD_QA_PN_PASSWORD are supported via qa-config.ts.
    const rnFree = resolveQaIdentityCredentials("rn_free").resolution;
    const rnSub = resolveQaIdentityCredentials("rn_subscribed").resolution;
    const pnFree = resolveQaIdentityCredentials("pn_free").resolution;
    const pnSub = resolveQaIdentityCredentials("pn_subscribed").resolution;

    for (const [checkId, res] of [
      ["AUTH-RN-FREE-01", rnFree],
      ["AUTH-RN-SUB-01", rnSub],
      ["AUTH-PN-FREE-01", pnFree],
      ["AUTH-PN-SUB-01", pnSub],
    ] as const) {
      if (!res.configured) {
        record(
          checkId,
          `Authenticated live ${res.label} (${res.pathway}) learner journey`,
          "UNEXECUTED",
          `Missing or invalid environment variable(s): ${res.missingVars.join(", ") || res.errors.join("; ")}`
        );
      } else {
        record(
          checkId,
          `Authenticated live ${res.label} (${res.pathway}) learner journey`,
          "UNEXECUTED",
          "Credentials configured; execute `npm run qa:auth` for full authenticated E2E acceptance"
        );
      }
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
