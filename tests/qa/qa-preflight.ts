import fs from "node:fs";
import path from "node:path";
import {
  auditQaConfiguration,
  QA_CHROME_PATH_VAR,
  QA_SUPPORT_DESTINATION_VAR,
  type QaConfigAudit,
  type QaStrategyMode,
} from "./qa-config";

export type PreflightClassification =
  | "CONFIGURATION READY"
  | "SESSION EXPIRED - SIGN IN REQUIRED"
  | "CONFIGURATION INCOMPLETE"
  | "INFRASTRUCTURE UNAVAILABLE"
  | "EXTERNAL ADMINISTRATOR ACTION REQUIRED";

export interface PreflightCheckItem {
  id: string;
  label: string;
  status: "PASS" | "FAIL" | "BLOCKED" | "NOT_VERIFIED";
  detail: string;
}

export interface PreflightResult {
  classification: PreflightClassification;
  mode: QaStrategyMode;
  exitCode: number;
  audit: QaConfigAudit;
  browserPath: string | null;
  sessionState: "valid" | "expired" | "absent";
  checks: PreflightCheckItem[];
  missingEnvVars: string[];
  adminActionsRequired: string[];
}

export interface PreflightOptions {
  env?: Record<string, string | undefined>;
  cwd?: string;
  mode?: QaStrategyMode;
  checkNetwork?: boolean;
  fileExists?: (filePath: string) => boolean;
  readFile?: (filePath: string) => string;
  fetchImpl?: typeof fetch;
}

const DEFAULT_CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
];

export function detectBrowserExecutable(
  env: Record<string, string | undefined> = process.env,
  fileExists: (p: string) => boolean = fs.existsSync
): string | null {
  const custom = env[QA_CHROME_PATH_VAR]?.trim();
  const candidates = custom
    ? [custom, ...DEFAULT_CHROME_CANDIDATES]
    : DEFAULT_CHROME_CANDIDATES;
  for (const candidate of candidates) {
    if (candidate && fileExists(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function inspectStorageStateSession(
  storageStatePath: string,
  fileExists: (p: string) => boolean = fs.existsSync,
  readFile: (p: string) => string = (p) => fs.readFileSync(p, "utf8")
): "valid" | "expired" | "absent" {
  if (!fileExists(storageStatePath)) {
    return "absent";
  }
  try {
    const raw = JSON.parse(readFile(storageStatePath)) as {
      cookies?: Array<{ name?: string; expires?: number }>;
    };
    const cookies = Array.isArray(raw?.cookies) ? raw.cookies : [];
    if (cookies.length === 0) {
      return "expired";
    }
    const nowSec = Date.now() / 1000;
    const sessionCookies = cookies.filter((c) =>
      typeof c.name === "string" && /session|auth|token|next-auth/i.test(c.name)
    );
    const relevant = sessionCookies.length > 0 ? sessionCookies : cookies;
    const hasExpired = relevant.some(
      (c) => typeof c.expires === "number" && c.expires > 0 && c.expires <= nowSec
    );
    return hasExpired ? "expired" : "valid";
  } catch {
    return "expired";
  }
}

export async function runPreflightChecks(
  options: PreflightOptions = {}
): Promise<PreflightResult> {
  const env = options.env ?? process.env;
  const cwd = options.cwd ?? process.cwd();
  const fileExists = options.fileExists ?? fs.existsSync;
  const readFile = options.readFile ?? ((p: string) => fs.readFileSync(p, "utf8"));
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  const audit = auditQaConfiguration(env, options.mode);
  const checks: PreflightCheckItem[] = [];
  const missingEnvVars: string[] = [];
  const adminActionsRequired: string[] = [];

  let infraFailure = false;
  let configMalformed = false;
  let sessionExpired = false;

  // 1. Test infrastructure files
  const requiredFiles = [
    "tests/browser-qa.spec.ts",
    "tests/qa/qa-config.ts",
    "tests/qa/authenticated-acceptance.spec.ts",
  ];
  const missingFiles = requiredFiles.filter(
    (rel) => !fileExists(path.join(cwd, rel))
  );
  if (missingFiles.length > 0) {
    infraFailure = true;
    checks.push({
      id: "INFRA-FILES",
      label: "QA test infrastructure files",
      status: "FAIL",
      detail: `Missing required file(s): ${missingFiles.join(", ")}`,
    });
  } else {
    checks.push({
      id: "INFRA-FILES",
      label: "QA test infrastructure files",
      status: "PASS",
      detail: `All ${requiredFiles.length} QA harness files present`,
    });
  }

  // 2. Browser executable
  const browserPath = detectBrowserExecutable(env, fileExists);
  if (!browserPath) {
    infraFailure = true;
    checks.push({
      id: "INFRA-BROWSER",
      label: "Chromium/Chrome/Edge browser executable",
      status: "FAIL",
      detail: `No browser executable found. Set ${QA_CHROME_PATH_VAR}.`,
    });
  } else {
    checks.push({
      id: "INFRA-BROWSER",
      label: "Chromium/Chrome/Edge browser executable",
      status: "PASS",
      detail: `Detected at ${browserPath}`,
    });
  }

  // 3. Base URL
  if (!audit.baseUrlValid) {
    configMalformed = true;
    checks.push({
      id: "CFG-BASE-URL",
      label: "Application base URL",
      status: "FAIL",
      detail: "PREPFORD_QA_BASE_URL is invalid (must be http:// or https://)",
    });
  } else {
    checks.push({
      id: "CFG-BASE-URL",
      label: "Application base URL",
      status: "PASS",
      detail: `Configured (${audit.baseUrl})`,
    });
  }

  // 4. QA Identity & Session Strategy
  const resolvedStoragePath = path.isAbsolute(audit.storageStatePath)
    ? audit.storageStatePath
    : path.join(cwd, audit.storageStatePath);
  const sessionState = inspectStorageStateSession(
    resolvedStoragePath,
    fileExists,
    readFile
  );

  if (audit.mode === "single_account") {
    if (sessionState === "expired") {
      sessionExpired = true;
      checks.push({
        id: "CFG-SINGLE-ACCOUNT",
        label: "Single-account free QA session",
        status: "BLOCKED",
        detail: `Stored browser session at ${audit.storageStatePath} is expired; user must sign in again directly through the browser`,
      });
    } else if (sessionState === "valid") {
      checks.push({
        id: "CFG-SINGLE-ACCOUNT",
        label: "Single-account free QA session",
        status: "PASS",
        detail: `Valid reusable browser session detected at ${audit.storageStatePath} (credentials never stored in source/logs)`,
      });
    } else if (audit.hasAnyFreeIdentityConfigured) {
      checks.push({
        id: "CFG-SINGLE-ACCOUNT",
        label: "Single-account free QA session",
        status: "PASS",
        detail: "Authorized free QA account configured; browser sign-in ready",
      });
    } else {
      checks.push({
        id: "CFG-SINGLE-ACCOUNT",
        label: "Single-account free QA session",
        status: "PASS",
        detail: "Single-account interactive browser sign-in enabled (user signs in directly in browser; credentials never enter chat, logs, or source)",
      });
    }

    if (audit.duplicateIdentityEmails) {
      configMalformed = true;
      checks.push({
        id: "CFG-ID-UNIQUE",
        label: "Configured identity email uniqueness",
        status: "FAIL",
        detail: audit.errors.filter((e) => e.includes("shares an email")).join("; "),
      });
    }

    // Check if any explicitly supplied identity env var is malformed
    for (const identity of audit.identities) {
      if (identity.errors.length > 0 && identity.missingVars.length === 0) {
        configMalformed = true;
        checks.push({
          id: `CFG-ID-${identity.id.toUpperCase()}`,
          label: `QA Identity: ${identity.label} (${identity.pathway}, ${identity.tier})`,
          status: "FAIL",
          detail: identity.errors.join("; "),
        });
      }
    }

    // Optional external dependency: Subscribed-user live acceptance
    if (audit.hasAnySubscribedIdentityConfigured) {
      checks.push({
        id: "OPT-SUBSCRIBED-LIVE",
        label: "Subscribed-user live acceptance",
        status: "PASS",
        detail: "Subscribed QA account configured for live acceptance",
      });
    } else {
      checks.push({
        id: "OPT-SUBSCRIBED-LIVE",
        label: "Subscribed-user live acceptance",
        status: "NOT_VERIFIED",
        detail:
          "Not verified (no subscribed account exists; subscription enforcement covered by automated tests, source inspection, and backend authorization checks)",
      });
    }

    // Optional external dependency: Message Support receiving destination
    if (audit.supportDestinationConfigured) {
      checks.push({
        id: "OPT-SUPPORT-DELIVERY",
        label: "Message Support live delivery destination",
        status: "PASS",
        detail: `${QA_SUPPORT_DESTINATION_VAR} is configured`,
      });
    } else if (audit.supportDestinationErrors.length > 0 && env[QA_SUPPORT_DESTINATION_VAR]?.trim()) {
      configMalformed = true;
      checks.push({
        id: "OPT-SUPPORT-DELIVERY",
        label: "Message Support live delivery destination",
        status: "FAIL",
        detail: audit.supportDestinationErrors.join("; "),
      });
    } else {
      checks.push({
        id: "OPT-SUPPORT-DELIVERY",
        label: "Message Support live delivery destination",
        status: "NOT_VERIFIED",
        detail:
          "Not verified (receiving destination unavailable / not configured; reported separately from mandatory learner acceptance)",
      });
    }
  } else {
    // Four-identity mode (legacy/optional strict provisioning mode)
    for (const identity of audit.identities) {
      if (identity.configured) {
        checks.push({
          id: `CFG-ID-${identity.id.toUpperCase()}`,
          label: `QA Identity: ${identity.label} (${identity.pathway}, ${identity.tier})`,
          status: "PASS",
          detail: `Configured via ${identity.source === "legacy_alias" ? "legacy env alias" : "primary env vars"}`,
        });
      } else if (identity.errors.length > 0 && identity.missingVars.length === 0) {
        configMalformed = true;
        checks.push({
          id: `CFG-ID-${identity.id.toUpperCase()}`,
          label: `QA Identity: ${identity.label} (${identity.pathway}, ${identity.tier})`,
          status: "FAIL",
          detail: identity.errors.join("; "),
        });
      } else {
        missingEnvVars.push(...identity.missingVars);
        adminActionsRequired.push(
          `Provision ${identity.label} (${identity.pathway}, ${identity.tier}) and populate ${identity.missingVars.join(" & ")}`
        );
        checks.push({
          id: `CFG-ID-${identity.id.toUpperCase()}`,
          label: `QA Identity: ${identity.label} (${identity.pathway}, ${identity.tier})`,
          status: "BLOCKED",
          detail: `Missing environment variable(s): ${identity.missingVars.join(", ")}`,
        });
      }
    }

    if (audit.duplicateIdentityEmails) {
      configMalformed = true;
      checks.push({
        id: "CFG-ID-UNIQUE",
        label: "Four-identity independence",
        status: "FAIL",
        detail: audit.errors.filter((e) => e.includes("shares an email")).join("; "),
      });
    } else if (audit.identities.filter((i) => i.configured).length >= 2) {
      checks.push({
        id: "CFG-ID-UNIQUE",
        label: "Four-identity independence",
        status: "PASS",
        detail: "Configured identities use distinct email addresses",
      });
    }

    // 5. Support QA destination
    if (audit.supportDestinationConfigured) {
      checks.push({
        id: "CFG-SUPPORT-DEST",
        label: "Authorized QA Support destination",
        status: "PASS",
        detail: `${QA_SUPPORT_DESTINATION_VAR} is configured`,
      });
    } else {
      const isMissingOnly = !env[QA_SUPPORT_DESTINATION_VAR]?.trim();
      if (isMissingOnly) {
        missingEnvVars.push(QA_SUPPORT_DESTINATION_VAR);
        adminActionsRequired.push(
          `Authorize a safe support-testing destination and set ${QA_SUPPORT_DESTINATION_VAR}`
        );
        checks.push({
          id: "CFG-SUPPORT-DEST",
          label: "Authorized QA Support destination",
          status: "BLOCKED",
          detail: `Missing environment variable: ${QA_SUPPORT_DESTINATION_VAR}`,
        });
      } else {
        configMalformed = true;
        checks.push({
          id: "CFG-SUPPORT-DEST",
          label: "Authorized QA Support destination",
          status: "FAIL",
          detail: audit.supportDestinationErrors.join("; "),
        });
      }
    }
  }

  // 6. Optional network reachability probe
  if (options.checkNetwork && audit.baseUrlValid && typeof fetchImpl === "function") {
    try {
      const res = await fetchImpl(`${audit.baseUrl}/dashboards/nclex-rn`, {
        method: "GET",
      });
      if (res.status >= 500) {
        infraFailure = true;
        checks.push({
          id: "NET-APP",
          label: "Application reachability",
          status: "FAIL",
          detail: `Target ${audit.baseUrl} returned HTTP ${res.status}`,
        });
      } else {
        checks.push({
          id: "NET-APP",
          label: "Application reachability",
          status: "PASS",
          detail: `Target ${audit.baseUrl} reachable (HTTP ${res.status})`,
        });
      }
    } catch (err: unknown) {
      infraFailure = true;
      checks.push({
        id: "NET-APP",
        label: "Application reachability",
        status: "FAIL",
        detail: `Target ${audit.baseUrl} unreachable: ${err instanceof Error ? err.message : "network error"}`,
      });
    }
  }

  let classification: PreflightClassification;
  if (infraFailure) {
    classification = "INFRASTRUCTURE UNAVAILABLE";
  } else if (configMalformed) {
    classification = "CONFIGURATION INCOMPLETE";
  } else if (sessionExpired) {
    classification = "SESSION EXPIRED - SIGN IN REQUIRED";
  } else if (missingEnvVars.length > 0 || adminActionsRequired.length > 0) {
    classification = "EXTERNAL ADMINISTRATOR ACTION REQUIRED";
  } else {
    classification = "CONFIGURATION READY";
  }

  return {
    classification,
    mode: audit.mode,
    exitCode: classification === "CONFIGURATION READY" ? 0 : 1,
    audit,
    browserPath,
    sessionState,
    checks,
    missingEnvVars: Array.from(new Set(missingEnvVars)),
    adminActionsRequired,
  };
}

function isDirectCliRun(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  return entry.endsWith("qa-preflight.ts") || entry.endsWith("qa-preflight.js");
}

if (isDirectCliRun()) {
  const args = new Set(process.argv.slice(2));
  const checkNetwork = args.has("--check-network");
  const jsonOutput = args.has("--json");
  const modeArg = process.argv.find((a) => a.startsWith("--mode="))?.split("=")[1];
  const mode: QaStrategyMode | undefined =
    modeArg === "four_identity" || modeArg === "single_account"
      ? modeArg
      : undefined;

  runPreflightChecks({ checkNetwork, mode })
    .then((result) => {
      if (jsonOutput) {
        console.log(JSON.stringify(result, null, 2));
      } else {
        console.log(`=== PREPFORD QA PREFLIGHT (${result.mode}) ===`);
        console.log(`STATUS: ${result.classification}`);
        for (const c of result.checks) {
          console.log(`[${c.status}] ${c.id}: ${c.label} — ${c.detail}`);
        }
        if (result.missingEnvVars.length > 0) {
          console.log(`\nMissing environment variables (names only):`);
          for (const v of result.missingEnvVars) {
            console.log(`  - ${v}`);
          }
        }
      }
      process.exitCode = result.exitCode;
    })
    .catch((err) => {
      console.error("Preflight failed:", err);
      process.exitCode = 1;
    });
}
