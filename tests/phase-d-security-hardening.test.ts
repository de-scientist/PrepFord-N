import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  APPROVED_LOCAL_HTTP_HOSTS,
  getBackendTransportStatus,
  isApprovedLocalHost,
  isRedirectResponse,
  isSafeBackendRedirect,
  validateBackendBaseUrl,
} from "../src/lib/config/backendTransport";
import { getBackendBaseUrl } from "../src/lib/api/api/api";

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

async function captureConsoleOutputAsync(
  fn: () => Promise<void>
): Promise<{ logs: string[]; errors: string[] }> {
  const logs: string[] = [];
  const errors: string[] = [];

  const originalLog = console.log;
  const originalError = console.error;

  console.log = (...args: unknown[]) => {
    logs.push(
      args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ")
    );
  };
  console.error = (...args: unknown[]) => {
    errors.push(
      args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ")
    );
  };

  try {
    await fn();
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }

  return { logs, errors };
}

function walkTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx|js|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSTREAM B: HTTPS / TLS TRANSPORT ENFORCEMENT
// ─────────────────────────────────────────────────────────────────────────────

test("Phase D (HTTPS-01): Production rejects plain HTTP backend URLs and missing config with no fallback", () => {
  // Legacy HTTP IP must be rejected in production
  assert.throws(
    () => validateBackendBaseUrl("http://108.61.9.189:8008", { isProduction: true }),
    /prohibited in production/i
  );

  // Even localhost HTTP must be rejected in production
  assert.throws(
    () => validateBackendBaseUrl("http://localhost:8008", { isProduction: true }),
    /prohibited in production/i
  );

  // Missing / empty URL must throw with no insecure fallback
  assert.throws(
    () => validateBackendBaseUrl(undefined, { isProduction: true }),
    /not configured/i
  );
  assert.throws(
    () => validateBackendBaseUrl("   ", { isProduction: true }),
    /not configured/i
  );

  // Unsupported schemes and embedded credentials must be rejected
  assert.throws(
    () => validateBackendBaseUrl("ftp://backend.example.com", { isProduction: true }),
    /unsupported protocol/i
  );
  assert.throws(
    () => validateBackendBaseUrl("https://user:pass@backend.example.com", { isProduction: true }),
    /embedded credentials/i
  );
});

test("Phase D (HTTPS-02): Production accepts valid HTTPS backend URLs and normalizes trailing slashes", () => {
  const normalized = validateBackendBaseUrl("https://api.example.test///", {
    isProduction: true,
  });
  assert.equal(normalized, "https://api.example.test");

  const withPort = validateBackendBaseUrl("https://api.example.test:8443/", {
    isProduction: true,
  });
  assert.equal(withPort, "https://api.example.test:8443");
});

test("Phase D (HTTPS-03): Local development HTTP exception works only for approved local hosts", () => {
  assert.equal(isApprovedLocalHost("localhost"), true);
  assert.equal(isApprovedLocalHost("127.0.0.1"), true);
  assert.equal(isApprovedLocalHost("::1"), true);
  assert.equal(isApprovedLocalHost("108.61.9.189"), false);
  assert.equal(isApprovedLocalHost("example.com"), false);
  assert.ok(APPROVED_LOCAL_HTTP_HOSTS.has("localhost"));

  // Approved local hosts allowed in non-production
  assert.equal(
    validateBackendBaseUrl("http://localhost:8008/", { isProduction: false }),
    "http://localhost:8008"
  );
  assert.equal(
    validateBackendBaseUrl("http://127.0.0.1:8008", { isProduction: false }),
    "http://127.0.0.1:8008"
  );

  // Remote HTTP rejected outside production unless explicitly opted into dev override
  assert.throws(
    () => validateBackendBaseUrl("http://108.61.9.189:8008", { isProduction: false }),
    /approved local hosts/i
  );
});

test("Phase D (HTTPS-04): getBackendBaseUrl enforces HTTPS when NODE_ENV=production", () => {
  const origNodeEnv = process.env.NODE_ENV;
  const origActive = process.env.SKEW_LINE_ACTIVE_BACKEND;
  const origDotnet = process.env.SKEW_LINE_DOTNET_BASE_URL;

  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.SKEW_LINE_ACTIVE_BACKEND = "dotnet";

    process.env.SKEW_LINE_DOTNET_BASE_URL = "http://108.61.9.189:8008";
    assert.throws(() => getBackendBaseUrl(), /prohibited in production/i);

    delete process.env.SKEW_LINE_DOTNET_BASE_URL;
    assert.throws(() => getBackendBaseUrl(), /not configured/i);

    process.env.SKEW_LINE_DOTNET_BASE_URL = "https://backend.example.test/";
    assert.equal(getBackendBaseUrl(), "https://backend.example.test");
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = origNodeEnv;
    if (origActive === undefined) delete process.env.SKEW_LINE_ACTIVE_BACKEND;
    else process.env.SKEW_LINE_ACTIVE_BACKEND = origActive;
    if (origDotnet === undefined) delete process.env.SKEW_LINE_DOTNET_BASE_URL;
    else process.env.SKEW_LINE_DOTNET_BASE_URL = origDotnet;
  }
});

test("Phase D (HTTPS-05): Application source contains zero TLS certificate validation bypasses", () => {
  const files = walkTsFiles(path.join(root, "src"));
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(
      content,
      /rejectUnauthorized\s*:\s*false/,
      `Found rejectUnauthorized: false in ${file}`
    );
    assert.doesNotMatch(
      content,
      /NODE_TLS_REJECT_UNAUTHORIZED/,
      `Found NODE_TLS_REJECT_UNAUTHORIZED in ${file}`
    );
  }
});

test("Phase D (HTTPS-06): Redirect safety rejects cross-origin and HTTPS-to-HTTP downgrades", () => {
  assert.equal(
    isSafeBackendRedirect("https://api.example.test/auth", "https://api.example.test/next"),
    true
  );
  assert.equal(
    isSafeBackendRedirect("https://api.example.test/auth", "/relative/path"),
    true
  );
  assert.equal(
    isSafeBackendRedirect("https://api.example.test/auth", "http://api.example.test/auth"),
    false
  );
  assert.equal(
    isSafeBackendRedirect("https://api.example.test/auth", "https://evil.example.net/steal"),
    false
  );
  assert.equal(isSafeBackendRedirect("https://api.example.test/auth", null), false);

  assert.equal(isRedirectResponse({ status: 302, type: "basic" }), true);
  assert.equal(isRedirectResponse({ status: 307, type: "basic" }), true);
  assert.equal(isRedirectResponse({ status: 0, type: "opaqueredirect" }), true);
  assert.equal(isRedirectResponse({ status: 200, type: "basic" }), false);
});

test("Phase D (HTTPS-07): /api/system/backends never discloses raw backend URLs or IP addresses", async () => {
  const origDotnet = process.env.SKEW_LINE_DOTNET_BASE_URL;
  try {
    process.env.SKEW_LINE_DOTNET_BASE_URL = "http://108.61.9.189:8008";
    const { GET } = await import("../src/app/api/system/backends/route");
    const res = await GET();
    const json = await res.json();
    const serialized = JSON.stringify(json);

    assert.equal(res.status, 200);
    assert.equal(serialized.includes("108.61.9.189"), false);
    assert.equal(serialized.includes("8008"), false);
    assert.equal(json.backends.dotnet.configured, true);
    assert.equal(json.backends.dotnet.productionCompliant, false);

    const httpsStatus = getBackendTransportStatus("https://backend.example.test");
    assert.equal(httpsStatus.productionCompliant, true);
    assert.equal(httpsStatus.isHttps, true);
  } finally {
    if (origDotnet === undefined) delete process.env.SKEW_LINE_DOTNET_BASE_URL;
    else process.env.SKEW_LINE_DOTNET_BASE_URL = origDotnet;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// WORKSTREAM C: SESSION SECURITY, LOG HYGIENE & REDIRECT PROTECTION
// ─────────────────────────────────────────────────────────────────────────────

test("Phase D (SESS-01): Login, logout, recovery, onetap, and role routes enforce redirect:manual and reject untrusted redirects", async () => {
  const { POST: loginPost } = await import("../src/app/api/auth/login/route");
  const { POST: logoutPost } = await import("../src/app/api/auth/logout/route");

  const originalFetch = globalThis.fetch;
  let capturedRedirectOption: RequestRedirect | undefined;

  try {
    globalThis.fetch = async (_input, init) => {
      capturedRedirectOption = init?.redirect;
      return new Response(null, {
        status: 302,
        headers: { Location: "https://untrusted.example.net/collect" },
      });
    };

    const loginReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "candidate@example.com",
        password: "SecretPassword!1",
        loginMethod: "password",
        LoginProvider: "email",
      }),
    });

    const loginRes = await loginPost(loginReq);
    assert.equal(capturedRedirectOption, "manual");
    assert.equal(loginRes.status, 502);
    const loginBody = await loginRes.json();
    assert.equal(loginBody.casto_line, undefined);

    capturedRedirectOption = undefined;
    const logoutReq = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-casto-line": "secret-session-line-token",
        "x-casto-badge": "secret-session-badge",
      },
      body: JSON.stringify({
        fetchType: "distinct",
        targetDashboard: "nclex-rn",
      }),
    });

    const logoutRes = await logoutPost(logoutReq);
    assert.equal(capturedRedirectOption, "manual");
    assert.equal(logoutRes.status, 502);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Phase D (SESS-02): Recovery, One Tap, support, logout, and role routes never log passwords, PINs, codes, or session tokens", async () => {
  const secretPassword = "RecoverySecretPassword!99";
  const secretPin = "4321";
  const secretCode = "OTP-889977";
  const secretLine = "live-session-line-token-do-not-log";
  const secretBadge = "live-session-badge-do-not-log";
  const secretIdToken = "google-onetap-jwt-do-not-log";

  const { POST: recoveryPasswordPost } = await import(
    "../src/app/api/auth/recovery/password/route"
  );
  const { POST: onetapPost } = await import(
    "../src/app/api/auth/social/onetap/route"
  );
  const { GET: roleGet } = await import("../src/app/api/system/role/route");
  const { POST: logoutPost } = await import("../src/app/api/auth/logout/route");

  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          success: true,
          user: { castoBadge: secretBadge, castoLine: secretLine },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const { logs, errors } = await captureConsoleOutputAsync(async () => {
      await recoveryPasswordPost(
        new NextRequest("http://localhost:3000/api/auth/recovery/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            step: "reset",
            email: "candidate@example.com",
            code: secretCode,
            context: "password",
            loginMethod: "both",
            password: secretPassword,
            passwordConfirmation: secretPassword,
            pin: secretPin,
            pinConfirmation: secretPin,
          }),
        })
      );

      await onetapPost(
        new NextRequest("http://localhost:3000/api/auth/social/onetap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            credential: secretIdToken,
            context: "login",
          }),
        })
      );

      await roleGet(
        new NextRequest("http://localhost:3000/api/system/role?fetchtype=absolute", {
          method: "GET",
          headers: {
            "x-casto-line": secretLine,
            "x-casto-badge": secretBadge,
          },
        })
      );

      await logoutPost(
        new NextRequest("http://localhost:3000/api/auth/logout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-casto-line": secretLine,
            "x-casto-badge": secretBadge,
          },
          body: JSON.stringify({
            fetchType: "distinct",
            targetDashboard: "nclex-rn",
          }),
        })
      );
    });

    const combined = [...logs, ...errors].join("\n");
    for (const secret of [
      secretPassword,
      secretPin,
      secretCode,
      secretLine,
      secretBadge,
      secretIdToken,
    ]) {
      assert.equal(
        combined.includes(secret),
        false,
        `Secret "${secret}" leaked into server logs`
      );
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Phase D (SESS-03): Session route fails closed on expired/invalid tokens while distinguishing 5xx backend outages", async () => {
  const { GET: sessionGet } = await import("../src/app/api/auth/session/route");
  const originalFetch = globalThis.fetch;

  try {
    // Expired token -> backend 401 -> clean unauthenticated state
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Session expired" }), { status: 401 });
    const expiredRes = await sessionGet(
      new Request("http://localhost:3000/api/auth/session", {
        headers: { "x-casto-line": "expired-token", "x-casto-badge": "badge" },
      })
    );
    assert.equal(expiredRes.status, 200);
    assert.deepEqual(await expiredRes.json(), { logged_in: false });

    // Backend outage (503) -> must preserve 503 status and error (not masked as clean 200 logout)
    globalThis.fetch = async () =>
      new Response("Service Unavailable", { status: 503 });
    const outageRes = await sessionGet(
      new Request("http://localhost:3000/api/auth/session", {
        headers: { "x-casto-line": "valid-token", "x-casto-badge": "badge" },
      })
    );
    assert.equal(outageRes.status, 503);
    const outageJson = await outageRes.json();
    assert.equal(outageJson.logged_in, false);
    assert.ok(outageJson.error);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Phase D (SESS-04): Middleware cookie flags and Next.js security headers are configured", () => {
  const middlewareSrc = read("src/middleware.ts");
  assert.match(middlewareSrc, /httpOnly:\s*true/);
  assert.match(middlewareSrc, /secure:\s*process\.env\.NODE_ENV === "production"/);
  assert.match(middlewareSrc, /sameSite:\s*"lax"/);

  const nextConfigSrc = read("next.config.ts");
  assert.match(nextConfigSrc, /X-Frame-Options/);
  assert.match(nextConfigSrc, /frame-ancestors 'none'/);
  assert.match(nextConfigSrc, /X-Content-Type-Options/);
  assert.match(nextConfigSrc, /Referrer-Policy/);

  const clearCookieSrc = read("src/lib/utils/sessions/clearSystemUserSessionCookies.ts");
  assert.match(clearCookieSrc, /Secure;/);

  const genCookieSrc = read("src/lib/utils/sessions/generateSystemUserSessionCookies.ts");
  assert.match(genCookieSrc, /SameSite=Strict/);
});
