import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  auditQaConfiguration,
  resolveQaIdentityCredentials,
} from "./qa/qa-config";
import { runPreflightChecks } from "./qa/qa-preflight";

const VALID_ALL_ENV: Record<string, string> = {
  PREPFORD_QA_BASE_URL: "http://127.0.0.1:3000",
  PREPFORD_QA_RN_FREE_EMAIL: "rn-free@qa.prepford.com",
  PREPFORD_QA_RN_FREE_PASSWORD: "redacted-test-pass-1",
  PREPFORD_QA_RN_SUBSCRIBED_EMAIL: "rn-sub@qa.prepford.com",
  PREPFORD_QA_RN_SUBSCRIBED_PASSWORD: "redacted-test-pass-2",
  PREPFORD_QA_PN_FREE_EMAIL: "pn-free@qa.prepford.com",
  PREPFORD_QA_PN_FREE_PASSWORD: "redacted-test-pass-3",
  PREPFORD_QA_PN_SUBSCRIBED_EMAIL: "pn-sub@qa.prepford.com",
  PREPFORD_QA_PN_SUBSCRIBED_PASSWORD: "redacted-test-pass-4",
  PREPFORD_QA_SUPPORT_DESTINATION: "qa-support@prepford.com",
};

test("QA-CONFIG-01: Default single-account mode is CONFIGURATION READY without 4 accounts and classifies optional dependencies as NOT_VERIFIED", async () => {
  const result = await runPreflightChecks({
    env: {},
    cwd: process.cwd(),
    fileExists: (p) => {
      if (p.endsWith("auth-session.json")) return false;
      return p.includes("chrome.exe") || fs.existsSync(p);
    },
  });

  assert.equal(result.mode, "single_account");
  assert.equal(result.classification, "CONFIGURATION READY");
  assert.equal(result.exitCode, 0);
  const subCheck = result.checks.find((c) => c.id === "OPT-SUBSCRIBED-LIVE");
  const supportCheck = result.checks.find((c) => c.id === "OPT-SUPPORT-DELIVERY");
  assert.equal(subCheck?.status, "NOT_VERIFIED");
  assert.equal(supportCheck?.status, "NOT_VERIFIED");
});

test("QA-CONFIG-01B: Expired stored browser session triggers SESSION EXPIRED - SIGN IN REQUIRED", async () => {
  const expiredSession = JSON.stringify({
    cookies: [{ name: "next-auth.session-token", expires: 1000 }],
  });
  const result = await runPreflightChecks({
    env: {},
    cwd: process.cwd(),
    fileExists: (p) =>
      p.endsWith("auth-session.json") || p.includes("chrome.exe") || fs.existsSync(p),
    readFile: () => expiredSession,
  });

  assert.equal(result.sessionState, "expired");
  assert.equal(result.classification, "SESSION EXPIRED - SIGN IN REQUIRED");
  assert.equal(result.exitCode, 1);
});

test("QA-CONFIG-01C: Four-identity mode with missing environment returns EXTERNAL ADMINISTRATOR ACTION REQUIRED without exposing secrets", async () => {
  const result = await runPreflightChecks({
    env: {},
    mode: "four_identity",
    cwd: process.cwd(),
    fileExists: (p) => p.includes("chrome.exe") || fs.existsSync(p),
  });

  assert.equal(result.mode, "four_identity");
  assert.equal(result.classification, "EXTERNAL ADMINISTRATOR ACTION REQUIRED");
  assert.equal(result.exitCode, 1);
  assert.ok(result.missingEnvVars.includes("PREPFORD_QA_RN_FREE_EMAIL"));
  assert.ok(result.missingEnvVars.includes("PREPFORD_QA_RN_SUBSCRIBED_EMAIL"));
  assert.ok(result.missingEnvVars.includes("PREPFORD_QA_PN_FREE_EMAIL"));
  assert.ok(result.missingEnvVars.includes("PREPFORD_QA_PN_SUBSCRIBED_EMAIL"));
  assert.ok(result.missingEnvVars.includes("PREPFORD_QA_SUPPORT_DESTINATION"));
});

test("QA-CONFIG-02: Placeholder or malformed values return CONFIGURATION INCOMPLETE", async () => {
  const result = await runPreflightChecks({
    env: {
      ...VALID_ALL_ENV,
      PREPFORD_QA_RN_FREE_EMAIL: "<optional-rn-test-account-email>",
      PREPFORD_QA_BASE_URL: "not-a-valid-url",
    },
    cwd: process.cwd(),
    fileExists: (p) => p.includes("chrome.exe") || fs.existsSync(p),
  });

  assert.equal(result.classification, "CONFIGURATION INCOMPLETE");
  assert.equal(result.exitCode, 1);
});

test("QA-CONFIG-03: Shared email across two identities is rejected as DUPLICATE_IDENTITY", async () => {
  const audit = auditQaConfiguration({
    ...VALID_ALL_ENV,
    PREPFORD_QA_RN_SUBSCRIBED_EMAIL: VALID_ALL_ENV.PREPFORD_QA_RN_FREE_EMAIL,
  });

  assert.equal(audit.duplicateIdentityEmails, true);
  assert.equal(audit.allIdentitiesConfigured, false);
  assert.ok(audit.errors.some((e) => e.includes("shares an email")));
});

test("QA-CONFIG-04: Never falls back from RN Subscribed to RN Free or between RN and PN", () => {
  const rnSub = resolveQaIdentityCredentials("rn_subscribed", {
    PREPFORD_QA_RN_FREE_EMAIL: "rn-free@qa.prepford.com",
    PREPFORD_QA_RN_FREE_PASSWORD: "secret",
    PREPFORD_QA_RN_EMAIL: "rn-legacy@qa.prepford.com",
    PREPFORD_QA_RN_PASSWORD: "secret",
  });

  assert.equal(rnSub.resolution.configured, false);
  assert.equal(rnSub.credentials, null);
  assert.deepEqual(rnSub.resolution.missingVars, [
    "PREPFORD_QA_RN_SUBSCRIBED_EMAIL",
    "PREPFORD_QA_RN_SUBSCRIBED_PASSWORD",
  ]);
});

test("QA-CONFIG-05: Missing browser executable returns INFRASTRUCTURE UNAVAILABLE", async () => {
  const result = await runPreflightChecks({
    env: VALID_ALL_ENV,
    cwd: process.cwd(),
    fileExists: (p) => {
      if (p.includes("chrome") || p.includes("msedge") || p.includes("chromium")) {
        return false;
      }
      return fs.existsSync(p);
    },
  });

  assert.equal(result.classification, "INFRASTRUCTURE UNAVAILABLE");
  assert.equal(result.exitCode, 1);
});

test("QA-CONFIG-06: Complete valid configuration returns CONFIGURATION READY and never leaks passwords", async () => {
  const result = await runPreflightChecks({
    env: VALID_ALL_ENV,
    mode: "four_identity",
    cwd: process.cwd(),
    fileExists: (p) =>
      p.endsWith("chrome.exe") || fs.existsSync(path.resolve(p)),
  });

  assert.equal(result.classification, "CONFIGURATION READY");
  assert.equal(result.exitCode, 0);

  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("redacted-test-pass-1"), false);
  assert.equal(serialized.includes("redacted-test-pass-2"), false);
  assert.equal(serialized.includes("redacted-test-pass-3"), false);
  assert.equal(serialized.includes("redacted-test-pass-4"), false);
});
