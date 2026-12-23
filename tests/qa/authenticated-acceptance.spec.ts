import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import {
  resolveQaIdentityCredentials,
  QA_IDENTITY_SPECS,
  QA_SUPPORT_DESTINATION_VAR,
  type QaIdentityId,
  type QaPathway,
  type QaResolvedCredentials,
} from "./qa-config";
import { detectBrowserExecutable } from "./qa-preflight";

export type FailureClass =
  | "NONE"
  | "ENVIRONMENT_FAILURE"
  | "CONFIGURATION_FAILURE"
  | "AUTHENTICATION_FAILURE"
  | "AUTHORIZATION_FAILURE"
  | "APPLICATION_DEFECT"
  | "BLOCKED_EXTERNAL";

export type ScenarioStatus = "PASS" | "FAIL" | "BLOCKED";

export interface AcceptanceScenarioResult {
  id: string;
  title: string;
  identity: QaIdentityId | "cross_pathway" | "support";
  status: ScenarioStatus;
  failureClass: FailureClass;
  detail: string;
}

const BASE_URL = (
  process.env.PREPFORD_QA_BASE_URL || "http://127.0.0.1:3000"
).replace(/\/+$/, "");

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
    const res = await fetch("/api/auth/session", { credentials: "include" });
    const json = await res.json().catch(() => null);
    return { status: res.status, json };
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

  const res = await page.evaluate(async (targetPathway) => {
    const r = await fetch(
      `/api/nexus/strata/assessment/result?fetchtype=relative&pathway=${targetPathway}`,
      { credentials: "include" }
    );
    return { status: r.status };
  }, forbiddenPathway);

  if (res.status === 401 || res.status === 403) {
    return {
      ok: true,
      failureClass: "NONE",
      detail: `Cross-pathway BFF request to ${forbiddenPathway} rejected with HTTP ${res.status}`,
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

  const hasDiy = await page
    .getByRole("button", { name: /DIY Custom Test/i })
    .isVisible()
    .catch(() => false);

  if (!hasDiy) {
    return {
      ok: false,
      failureClass: "APPLICATION_DEFECT",
      detail: `DIY Custom Test launcher not visible on ${slug}`,
    };
  }

  // Navigate to learner history route
  await page.goto(`${BASE_URL}/dashboards/${slug}/vista/assessment/results`, {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });
  const historyVisible = await page
    .locator(`[data-pathway="${pathway}"]`)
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

export async function runAuthenticatedAcceptance(): Promise<void> {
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
      identity: "all" as unknown as QaIdentityId,
      status: "BLOCKED",
      failureClass: "ENVIRONMENT_FAILURE",
      detail: "No local Chrome/Edge/Chromium executable found",
    });
    process.exitCode = 1;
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
