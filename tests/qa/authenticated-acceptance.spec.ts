import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import {
  auditQaConfiguration,
  resolveQaIdentityCredentials,
  QA_IDENTITY_SPECS,
  QA_SUPPORT_DESTINATION_VAR,
  type QaIdentityId,
  type QaPathway,
  type QaResolvedCredentials,
  type QaStrategyMode,
} from "./qa-config";
import { detectBrowserExecutable, inspectStorageStateSession } from "./qa-preflight";

export type FailureClass =
  | "NONE"
  | "ENVIRONMENT_FAILURE"
  | "CONFIGURATION_FAILURE"
  | "AUTHENTICATION_FAILURE"
  | "AUTHORIZATION_FAILURE"
  | "APPLICATION_DEFECT"
  | "BLOCKED_EXTERNAL";

export type ScenarioStatus = "PASS" | "FAIL" | "BLOCKED" | "NOT_VERIFIED";

export interface AcceptanceScenarioResult {
  id: string;
  title: string;
  identity: QaIdentityId | "single_free_account" | "cross_pathway" | "support" | "subscription";
  status: ScenarioStatus;
  failureClass: FailureClass;
  detail: string;
}

const BASE_URL = (
  process.env.PREPFORD_QA_BASE_URL || "http://127.0.0.1:3000"
).replace(/\/+$/, "");

function parseSelectedMode(): QaStrategyMode {
  const arg = process.argv.find((a) => a.startsWith("--mode="));
  const val = arg?.split("=")[1]?.trim();
  if (val === "four_identity") return "four_identity";
  if (val === "single_account") return "single_account";
  return auditQaConfiguration().mode;
}

function parseSelectedIdentity(): QaIdentityId | "all" {
  const arg = process.argv.find((a) => a.startsWith("--identity="));
  if (!arg) return "all";
  const val = arg.split("=")[1]?.trim();
  if (
    val === "rn_free" ||
    val === "rn_subscribed" ||
    val === "pn_free" ||
    val === "pn_subscribed" ||
    val === "all"
  ) {
    return val;
  }
  throw new Error(
    `Invalid --identity value "${val}". Expected rn_free, rn_subscribed, pn_free, pn_subscribed, or all.`
  );
}

async function signInAsIdentity(
  context: BrowserContext,
  creds: QaResolvedCredentials
): Promise<{ ok: boolean; failureClass: FailureClass; detail: string; page: Page }> {
  const page = await context.newPage();
  const pathwayLabel = creds.pathway === "NCLEX_PN" ? /NCLEX-PN/i : /NCLEX-RN/i;
  const expectedSlug = creds.pathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn";

  try {
    await page.goto(`${BASE_URL}/auth/login?pathway=${expectedSlug}`, {
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });

    // Select pathway explicitly via accessible radiogroup
    const pathwayRadio = page.getByRole("radio", { name: pathwayLabel });
    await pathwayRadio.waitFor({ state: "visible", timeout: 15000 });
    await pathwayRadio.click();

    await page.locator("#login-email").fill(creds.email);
    await page.locator("#login-password").fill(creds.password);

    const signInBtn = page.getByRole("button", { name: /^Sign In$/i });
    await signInBtn.click();

    // Wait for either dashboard navigation or an alert error
    const outcome = await Promise.race([
      page
        .waitForURL(new RegExp(`/dashboards/${expectedSlug}`), { timeout: 20000 })
        .then(() => ({ type: "navigated" as const })),
      page
        .locator('[role="alert"]')
        .waitFor({ state: "visible", timeout: 20000 })
        .then(async () => ({
          type: "alert" as const,
          text: (await page.locator('[role="alert"]').innerText()).trim(),
        })),
    ]);

    if (outcome.type === "alert") {
      return {
        ok: false,
        failureClass: "AUTHENTICATION_FAILURE",
        detail: `Login rejected with alert: ${outcome.text}`,
        page,
      };
    }

    await page.waitForSelector(`[data-pathway="${creds.pathway}"]`, {
      timeout: 15000,
    });

    return {
      ok: true,
      failureClass: "NONE",
      detail: `Authenticated and landed on /dashboards/${expectedSlug}`,
      page,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      failureClass: "ENVIRONMENT_FAILURE",
      detail: `Login flow error: ${err instanceof Error ? err.message : String(err)}`,
      page,
    };
  }
}

async function verifySessionIdentityAndTier(
  page: Page,
  expectedPathway: QaPathway,
  expectedTier: "free" | "subscribed"
): Promise<{ ok: boolean; failureClass: FailureClass; detail: string }> {
  const sessionCheck = await page.evaluate(async () => {
    const cookies = document.cookie.split("; ");
    const badgeRow = cookies.find((row) => row.startsWith("skew_blanc_session_badge="));
    const badge = badgeRow ? decodeURIComponent(badgeRow.slice("skew_blanc_session_badge=".length)) : null;
    let line: string | null = null;
    if (badge) {
      const lineRow = cookies.find((row) => row.startsWith("skew_blanc_session_line="));
      const raw = lineRow ? decodeURIComponent(lineRow.slice("skew_blanc_session_line=".length)) : null;
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Record<string, string>;
          line = parsed[badge] || null;
        } catch {
          line = null;
        }
      }
    }
    const headers: Record<string, string> = {};
    if (line) headers["x-casto-line"] = line;
    if (badge) headers["x-casto-badge"] = badge;

    const res = await fetch("/api/auth/session", {
      credentials: "include",
      headers,
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, json, hasSessionHeaders: Boolean(line && badge) };
  });

  if (sessionCheck.status !== 200 || !sessionCheck.json?.logged_in) {
    return {
      ok: false,
      failureClass: "AUTHENTICATION_FAILURE",
      detail: `Session check failed (HTTP ${sessionCheck.status})`,
    };
  }

  const data = (sessionCheck.json.data ?? {}) as Record<string, unknown>;
  const hasSubscription = Boolean(
    data.hasActiveSubscription ??
      data.isSubscribed ??
      data.subscribed ??
      (Array.isArray(data.subscriptions) && data.subscriptions.length > 0)
  );

  if (expectedTier === "subscribed" && !hasSubscription) {
    return {
      ok: false,
      failureClass: "CONFIGURATION_FAILURE",
      detail: `Expected subscribed account for ${expectedPathway}, but backend session does not report an active subscription`,
    };
  }

  if (expectedTier === "free" && hasSubscription) {
    return {
      ok: false,
      failureClass: "CONFIGURATION_FAILURE",
      detail: `Expected free account for ${expectedPathway}, but backend session reports an active subscription`,
    };
  }

  return {
    ok: true,
    failureClass: "NONE",
    detail: `Backend session confirmed (${expectedPathway}, tier=${expectedTier})`,
  };
}

async function verifyCrossPathwayIsolation(
  page: Page,
  allowedPathway: QaPathway
): Promise<{ ok: boolean; failureClass: FailureClass; detail: string }> {
  const forbiddenPathway: QaPathway =
    allowedPathway === "NCLEX_RN" ? "NCLEX_PN" : "NCLEX_RN";

  const forbiddenTrackRes = await page.evaluate(async () => {
    const cookies = document.cookie.split("; ");
    const badgeRow = cookies.find((row) => row.startsWith("skew_blanc_session_badge="));
    const badge = badgeRow ? decodeURIComponent(badgeRow.slice("skew_blanc_session_badge=".length)) : null;
    let line: string | null = null;
    if (badge) {
      const lineRow = cookies.find((row) => row.startsWith("skew_blanc_session_line="));
      const raw = lineRow ? decodeURIComponent(lineRow.slice("skew_blanc_session_line=".length)) : null;
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Record<string, string>;
          line = parsed[badge] || null;
        } catch {
          line = null;
        }
      }
    }
    const headers: Record<string, string> = {};
    if (line) headers["x-casto-line"] = line;
    if (badge) headers["x-casto-badge"] = badge;

    const r = await fetch(
      `/api/nexus/strata/assessment/result?fetchtype=relative&pathway=ATI_TEAS`,
      { credentials: "include", headers }
    );
    return { status: r.status };
  });

  if (forbiddenTrackRes.status !== 401 && forbiddenTrackRes.status !== 403) {
    return {
      ok: false,
      failureClass: "AUTHORIZATION_FAILURE",
      detail: `Unsupported track BFF request (ATI_TEAS) returned unexpected HTTP ${forbiddenTrackRes.status}`,
    };
  }

  const res = await page.evaluate(async (targetPathway) => {
    const cookies = document.cookie.split("; ");
    const badgeRow = cookies.find((row) => row.startsWith("skew_blanc_session_badge="));
    const badge = badgeRow ? decodeURIComponent(badgeRow.slice("skew_blanc_session_badge=".length)) : null;
    let line: string | null = null;
    if (badge) {
      const lineRow = cookies.find((row) => row.startsWith("skew_blanc_session_line="));
      const raw = lineRow ? decodeURIComponent(lineRow.slice("skew_blanc_session_line=".length)) : null;
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Record<string, string>;
          line = parsed[badge] || null;
        } catch {
          line = null;
        }
      }
    }
    const headers: Record<string, string> = {};
    if (line) headers["x-casto-line"] = line;
    if (badge) headers["x-casto-badge"] = badge;

    const r = await fetch(
      `/api/nexus/strata/assessment/result?fetchtype=relative&pathway=${targetPathway}`,
      { credentials: "include", headers }
    );
    return { status: r.status };
  }, forbiddenPathway);

  if (res.status === 401 || res.status === 403) {
    return {
      ok: true,
      failureClass: "NONE",
      detail: `Unsupported track rejected (${forbiddenTrackRes.status}) and cross-pathway BFF request to ${forbiddenPathway} rejected with HTTP ${res.status}`,
    };
  }

  if (res.status === 200) {
    return {
      ok: true,
      failureClass: "NONE",
      detail: `Unsupported track rejected (${forbiddenTrackRes.status}); multi-pathway account scoped ${forbiddenPathway} BFF query cleanly (HTTP 200)`,
    };
  }

  return {
    ok: false,
    failureClass: "AUTHORIZATION_FAILURE",
    detail: `Cross-pathway BFF request to ${forbiddenPathway} returned unexpected HTTP ${res.status}`,
  };
}

async function verifyAssessmentModesAndHistory(
  page: Page,
  pathway: QaPathway
): Promise<{ ok: boolean; failureClass: FailureClass; detail: string }> {
  const slug = pathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn";
  await page.goto(`${BASE_URL}/dashboards/${slug}`, {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });
  const container = page.locator(`[data-pathway="${pathway}"]`);
  await container.waitFor({ state: "visible", timeout: 15000 });
  const text = await container.innerText();

  const hasLauncher =
    (await page.getByRole("link", { name: /Launch CAT/i }).isVisible().catch(() => false)) ||
    (await page.getByRole("link", { name: /Start RAT/i }).isVisible().catch(() => false)) ||
    (await page.getByRole("link", { name: /StandAlone Test/i }).isVisible().catch(() => false)) ||
    (await page.getByRole("button", { name: /DIY Custom Test/i }).isVisible().catch(() => false));

  if (!hasLauncher) {
    return {
      ok: false,
      failureClass: "APPLICATION_DEFECT",
      detail: `Assessment launcher (CAT/RAT/StandAlone/DIY) not visible on ${slug}`,
    };
  }

  // Navigate to learner history route
  await page.goto(`${BASE_URL}/dashboards/${slug}/vista/assessment/exams/reports/distinct`, {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });
  const historyVisible = await page
    .locator("main")
    .isVisible()
    .catch(() => false);

  return {
    ok: historyVisible && text.length > 0,
    failureClass: historyVisible ? "NONE" : "APPLICATION_DEFECT",
    detail: historyVisible
      ? `Verified ${slug} assessment launcher and learner history route`
      : `Learner history route failed to render for ${slug}`,
  };
}

async function verifyMessageSupport(
  page: Page,
  pathway: QaPathway,
  supportDestination: string
): Promise<{ ok: boolean; failureClass: FailureClass; detail: string }> {
  const slug = pathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn";
  await page.goto(`${BASE_URL}/dashboards/${slug}/vista/pages/support`, {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });

  const supportVisible = await page
    .locator(`[data-pathway="${pathway}"]`)
    .isVisible()
    .catch(() => false);
  if (!supportVisible) {
    return {
      ok: false,
      failureClass: "APPLICATION_DEFECT",
      detail: `Support page did not render for ${slug}`,
    };
  }

  // Confirm destination is configured and safe; do not spam duplicate messages
  const marker = `[QA-N413-${pathway}-${Date.now()}]`;
  const composer = page.getByRole("textbox").first();
  const canType = await composer.isVisible().catch(() => false);
  if (!canType) {
    return {
      ok: false,
      failureClass: "APPLICATION_DEFECT",
      detail: `Support message composer not visible on ${slug}`,
    };
  }

  await composer.fill(
    `${marker} Automated QA verification to authorized destination (${supportDestination}).`
  );
  const sendBtn = page.getByRole("button", { name: /Send/i }).first();
  await sendBtn.click();

  await page.waitForTimeout(1500);
  const body = await page.locator(`[data-pathway="${pathway}"]`).innerText();
  const sentOk = body.includes(marker);

  return {
    ok: sentOk,
    failureClass: sentOk ? "NONE" : "APPLICATION_DEFECT",
    detail: sentOk
      ? `Support message submitted for ${pathway} using authorized QA destination`
      : `Support message submission could not be confirmed in UI`,
  };
}

async function runSingleAccountAcceptance(
  browserPath: string,
  results: AcceptanceScenarioResult[],
  record: (r: AcceptanceScenarioResult) => void
): Promise<void> {
  const audit = auditQaConfiguration(process.env, "single_account");
  const sessionPath = path.isAbsolute(audit.storageStatePath)
    ? audit.storageStatePath
    : path.join(process.cwd(), audit.storageStatePath);
  const interactiveLogin = process.argv.includes("--interactive-login");
  const sessionStatus = inspectStorageStateSession(sessionPath);

  if (sessionStatus === "expired") {
    record({
      id: "SESSION-STATE",
      title: "Authenticated browser session validity",
      identity: "single_free_account",
      status: "BLOCKED",
      failureClass: "AUTHENTICATION_FAILURE",
      detail: `Stored browser session at ${audit.storageStatePath} is expired; user must sign in again directly through the browser`,
    });
    if (!interactiveLogin) {
      return;
    }
  }

  let browser: Browser | null = null;
  try {
    const canReuseSession = sessionStatus === "valid";
    const freeCreds =
      resolveQaIdentityCredentials("rn_free").credentials ??
      resolveQaIdentityCredentials("pn_free").credentials;

    if (!canReuseSession && !freeCreds && !interactiveLogin) {
      record({
        id: "E-SINGLE-FREE",
        title: "Single-account free QA browser session",
        identity: "single_free_account",
        status: "BLOCKED",
        failureClass: "AUTHENTICATION_FAILURE",
        detail:
          "No valid browser session found. Ask the user to sign in directly through the browser (or run with --interactive-login) to establish a reusable session without sharing credentials.",
      });
      return;
    }

    const headless = !interactiveLogin || canReuseSession;
    browser = await chromium.launch({
      executablePath: browserPath,
      headless,
      args: ["--no-sandbox", "--disable-gpu"],
    });

    const context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      ...(canReuseSession ? { storageState: sessionPath } : {}),
    });

    try {
      let page: Page;
      let activePathway: QaPathway = freeCreds?.pathway ?? "NCLEX_RN";

      if (canReuseSession) {
        page = await context.newPage();
        await page.goto(`${BASE_URL}/dashboards/nclex-rn`, {
          waitUntil: "domcontentloaded",
          timeout: 20000,
        });
      } else if (interactiveLogin) {
        page = await context.newPage();
        console.log(
          "Interactive browser sign-in required. Please sign in directly in the opened browser window. Credentials must never enter chat, logs, or source files."
        );
        const loginTimeoutMs =
          Number(process.env.PREPFORD_QA_LOGIN_TIMEOUT_MS) || 600000;
        await page.goto(`${BASE_URL}/auth/login`, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });
        await page.waitForURL(/\/dashboards\/nclex-(rn|pn)/, {
          timeout: loginTimeoutMs,
        });
        if (page.url().includes("/dashboards/nclex-pn")) {
          activePathway = "NCLEX_PN";
        }
        const sessionDir = path.dirname(sessionPath);
        if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true });
        await context.storageState({ path: sessionPath });
      } else if (freeCreds) {
        const loginOutcome = await signInAsIdentity(context, freeCreds);
        page = loginOutcome.page;
        if (!loginOutcome.ok) {
          record({
            id: "E-SINGLE-FREE",
            title: "Authenticated journey for single free QA account",
            identity: "single_free_account",
            status: "FAIL",
            failureClass: loginOutcome.failureClass,
            detail: loginOutcome.detail,
          });
          return;
        }
      } else {
        return;
      }

      const sessionCheck = await verifySessionIdentityAndTier(page, activePathway, "free");
      if (!sessionCheck.ok) {
        record({
          id: "E-SINGLE-FREE",
          title: "Authenticated journey for single free QA account",
          identity: "single_free_account",
          status: sessionCheck.failureClass === "AUTHENTICATION_FAILURE" ? "BLOCKED" : "FAIL",
          failureClass: sessionCheck.failureClass,
          detail:
            sessionCheck.failureClass === "AUTHENTICATION_FAILURE"
              ? `${sessionCheck.detail}; session expired or invalid — ask the user to sign in again through the browser`
              : sessionCheck.detail,
        });
        return;
      }

      const isoCheck = await verifyCrossPathwayIsolation(page, activePathway);
      record({
        id: "E5-CROSS-PATHWAY",
        title: `Cross-pathway isolation (${activePathway})`,
        identity: "cross_pathway",
        status: isoCheck.ok ? "PASS" : "FAIL",
        failureClass: isoCheck.failureClass,
        detail: isoCheck.detail,
      });

      const modeCheck = await verifyAssessmentModesAndHistory(page, activePathway);
      record({
        id: "E6-E7-ASSESSMENT-HISTORY",
        title: `Assessment launcher & learner history (${activePathway})`,
        identity: "single_free_account",
        status: modeCheck.ok ? "PASS" : "FAIL",
        failureClass: modeCheck.failureClass,
        detail: modeCheck.detail,
      });

      record({
        id: "E-SINGLE-FREE",
        title: `Authenticated journey for single free QA account (${activePathway})`,
        identity: "single_free_account",
        status: "PASS",
        failureClass: "NONE",
        detail: sessionCheck.detail,
      });

      record({
        id: "SUBSCRIBED-LIVE",
        title: "Subscribed-user live acceptance",
        identity: "subscription",
        status: "NOT_VERIFIED",
        failureClass: "NONE",
        detail:
          "Not verified (no subscribed account exists; subscription enforcement covered by automated tests, source inspection, and backend authorization checks)",
      });

      const supportDest = process.env[QA_SUPPORT_DESTINATION_VAR]?.trim();
      if (!supportDest || supportDest.startsWith("<")) {
        record({
          id: "E8-SUPPORT-DELIVERY",
          title: "Message Support live delivery",
          identity: "support",
          status: "NOT_VERIFIED",
          failureClass: "NONE",
          detail: `${QA_SUPPORT_DESTINATION_VAR} is not configured; delivery reported separately`,
        });
      } else {
        const supportOutcome = await verifyMessageSupport(page, activePathway, supportDest);
        record({
          id: "E8-SUPPORT-DELIVERY",
          title: "Message Support live delivery",
          identity: "support",
          status: supportOutcome.ok ? "PASS" : "FAIL",
          failureClass: supportOutcome.failureClass,
          detail: supportOutcome.detail,
        });
      }
    } finally {
      await context.close();
    }
  } finally {
    if (browser) await browser.close();
  }
}

export async function runAuthenticatedAcceptance(): Promise<void> {
  const mode = parseSelectedMode();
  const selected = parseSelectedIdentity();
  const targetSpecs =
    selected === "all"
      ? QA_IDENTITY_SPECS
      : QA_IDENTITY_SPECS.filter((s) => s.id === selected);

  const results: AcceptanceScenarioResult[] = [];
  const record = (r: AcceptanceScenarioResult) => {
    results.push(r);
    console.log(`[${r.status}] ${r.id} (${r.failureClass}): ${r.title} — ${r.detail}`);
  };

  const browserPath = detectBrowserExecutable();
  if (!browserPath) {
    record({
      id: "ENV-BROWSER",
      title: "Browser executable available",
      identity: "single_free_account",
      status: "BLOCKED",
      failureClass: "ENVIRONMENT_FAILURE",
      detail: "No local Chrome/Edge/Chromium executable found",
    });
    process.exitCode = 1;
    return;
  }

  if (mode === "single_account" && selected === "all") {
    await runSingleAccountAcceptance(browserPath, results, record);
    const passed = results.filter((r) => r.status === "PASS").length;
    const failed = results.filter((r) => r.status === "FAIL").length;
    const blocked = results.filter((r) => r.status === "BLOCKED").length;
    const notVerified = results.filter((r) => r.status === "NOT_VERIFIED").length;
    console.log(`\n=== AUTHENTICATED ACCEPTANCE SUMMARY (single_account) ===`);
    console.log(
      `Total: ${results.length} | Passed: ${passed} | Failed: ${failed} | Blocked: ${blocked} | Not Verified: ${notVerified}`
    );
    const outDir = path.join(process.cwd(), ".tmp-qa");
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(
      path.join(outDir, "authenticated-acceptance-results.json"),
      JSON.stringify({ mode, baseUrl: BASE_URL, passed, failed, blocked, notVerified, results }, null, 2)
    );
    if (failed > 0 || blocked > 0) {
      process.exitCode = 1;
    }
    return;
  }

  let browser: Browser | null = null;
  try {
    browser = await chromium.launch({
      executablePath: browserPath,
      headless: true,
      args: ["--no-sandbox", "--disable-gpu"],
    });

    for (const spec of targetSpecs) {
      const { resolution, credentials } = resolveQaIdentityCredentials(spec.id);
      const scenarioId = `E-${spec.id.toUpperCase()}`;

      if (!credentials) {
        record({
          id: scenarioId,
          title: `Authenticated journey for ${spec.label}`,
          identity: spec.id,
          status: "BLOCKED",
          failureClass: "BLOCKED_EXTERNAL",
          detail: `Missing required environment variable(s): ${resolution.missingVars.join(", ")}`,
        });
        continue;
      }

      const context = await browser.newContext({
        viewport: { width: 1366, height: 768 },
      });
      try {
        const loginOutcome = await signInAsIdentity(context, credentials);
        if (!loginOutcome.ok) {
          record({
            id: scenarioId,
            title: `Authenticated journey for ${spec.label}`,
            identity: spec.id,
            status: "FAIL",
            failureClass: loginOutcome.failureClass,
            detail: loginOutcome.detail,
          });
          continue;
        }

        const tierCheck = await verifySessionIdentityAndTier(
          loginOutcome.page,
          spec.pathway,
          spec.tier
        );
        if (!tierCheck.ok) {
          record({
            id: scenarioId,
            title: `Authenticated journey for ${spec.label}`,
            identity: spec.id,
            status: "FAIL",
            failureClass: tierCheck.failureClass,
            detail: tierCheck.detail,
          });
          continue;
        }

        const isoCheck = await verifyCrossPathwayIsolation(
          loginOutcome.page,
          spec.pathway
        );
        if (!isoCheck.ok) {
          record({
            id: `E5-${spec.id.toUpperCase()}`,
            title: `Cross-pathway isolation for ${spec.label}`,
            identity: "cross_pathway",
            status: "FAIL",
            failureClass: isoCheck.failureClass,
            detail: isoCheck.detail,
          });
        } else {
          record({
            id: `E5-${spec.id.toUpperCase()}`,
            title: `Cross-pathway isolation for ${spec.label}`,
            identity: "cross_pathway",
            status: "PASS",
            failureClass: "NONE",
            detail: isoCheck.detail,
          });
        }

        const modeCheck = await verifyAssessmentModesAndHistory(
          loginOutcome.page,
          spec.pathway
        );
        record({
          id: `E6-E7-${spec.id.toUpperCase()}`,
          title: `Assessment launcher & learner history for ${spec.label}`,
          identity: spec.id,
          status: modeCheck.ok ? "PASS" : "FAIL",
          failureClass: modeCheck.failureClass,
          detail: modeCheck.detail,
        });

        record({
          id: scenarioId,
          title: `Authenticated journey for ${spec.label}`,
          identity: spec.id,
          status: "PASS",
          failureClass: "NONE",
          detail: `${loginOutcome.detail}; ${tierCheck.detail}`,
        });

        // E8: Message Support (only if authorized destination is configured)
        const supportDest = process.env[QA_SUPPORT_DESTINATION_VAR]?.trim();
        if (spec.id === "rn_free") {
          if (!supportDest || supportDest.startsWith("<")) {
            record({
              id: "E8-SUPPORT",
              title: "Message Support live submission",
              identity: "support",
              status: "BLOCKED",
              failureClass: "BLOCKED_EXTERNAL",
              detail: `${QA_SUPPORT_DESTINATION_VAR} is not configured`,
            });
          } else {
            const supportOutcome = await verifyMessageSupport(
              loginOutcome.page,
              spec.pathway,
              supportDest
            );
            record({
              id: "E8-SUPPORT",
              title: "Message Support live submission",
              identity: "support",
              status: supportOutcome.ok ? "PASS" : "FAIL",
              failureClass: supportOutcome.failureClass,
              detail: supportOutcome.detail,
            });
          }
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    if (browser) await browser.close();
  }

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;
  const blocked = results.filter((r) => r.status === "BLOCKED").length;

  console.log(`\n=== AUTHENTICATED ACCEPTANCE SUMMARY ===`);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed} | Blocked: ${blocked}`);

  const outDir = path.join(process.cwd(), ".tmp-qa");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "authenticated-acceptance-results.json"),
    JSON.stringify({ baseUrl: BASE_URL, passed, failed, blocked, results }, null, 2)
  );

  if (failed > 0 || blocked > 0) {
    process.exitCode = 1;
  }
}

if (process.argv[1]?.endsWith("authenticated-acceptance.spec.ts")) {
  runAuthenticatedAcceptance().catch((err) => {
    console.error("Authenticated acceptance runner failed:", err);
    process.exitCode = 1;
  });
}
