import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import nextConfig from "../next.config";
import { PN_PLATFORM_VIDEO, RN_PLATFORM_VIDEO, HOME_PLATFORM_VIDEO } from "../src/lib/hero-videos";
import {
  BackendTransportUnavailableError,
  fetchWithBackendRetry,
} from "../src/lib/config/backendTransport";

const ROOT = process.cwd();

test("N47-E01: PN, RN, and Home hero videos have non-empty posterSrc pointing to existing public assets", () => {
  for (const video of [HOME_PLATFORM_VIDEO, RN_PLATFORM_VIDEO, PN_PLATFORM_VIDEO]) {
    assert.ok(video.posterSrc && video.posterSrc.trim().length > 0, `${video.id} posterSrc must be non-empty`);
    const assetPath = path.join(ROOT, "public", video.posterSrc.replace(/^\//, ""));
    assert.ok(fs.existsSync(assetPath), `Poster asset missing on disk: ${assetPath}`);
  }

  const componentSrc = fs.readFileSync(
    path.join(ROOT, "src/components/video/hero-background-video.tsx"),
    "utf8"
  );
  assert.match(componentSrc, /resolvedPosterSrc/);
});

test("N47-E02: next.config.ts permanently redirects /pages/study-guide to canonical /study-guide", async () => {
  assert.equal(typeof nextConfig.redirects, "function");
  const redirects = await nextConfig.redirects!();
  const exact = redirects.find((r) => r.source === "/pages/study-guide");
  const wildcard = redirects.find((r) => r.source === "/pages/study-guide/:path*");

  assert.ok(exact, "Expected /pages/study-guide redirect");
  assert.equal(exact.destination, "/study-guide");
  assert.equal(exact.permanent, true);

  assert.ok(wildcard, "Expected /pages/study-guide/:path* redirect");
  assert.equal(wildcard.destination, "/study-guide/:path*");
  assert.equal(wildcard.permanent, true);
});

test("N47-E03: fetchWithBackendRetry retries idempotent GET once on transport failure and preserves 5xx", async () => {
  const originalFetch = globalThis.fetch;
  try {
    let attempts = 0;
    globalThis.fetch = (async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new TypeError("fetch failed");
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    const res = await fetchWithBackendRetry("https://example.test/api/test", { method: "GET" }, { retryDelayMs: 1 });
    assert.equal(attempts, 2);
    assert.equal(res.status, 200);

    // POST must not retry on transport failure
    let postAttempts = 0;
    globalThis.fetch = (async () => {
      postAttempts += 1;
      throw new TypeError("fetch failed");
    }) as typeof fetch;

    await assert.rejects(
      () => fetchWithBackendRetry("https://example.test/api/test", { method: "POST" }, { retryDelayMs: 1 }),
      (err: unknown) => err instanceof BackendTransportUnavailableError && err.status === 503
    );
    assert.equal(postAttempts, 1);

    // Upstream 500 must be returned immediately without retry
    let fiveHundredAttempts = 0;
    globalThis.fetch = (async () => {
      fiveHundredAttempts += 1;
      return new Response(JSON.stringify({ error: "Upstream 500" }), { status: 500 });
    }) as typeof fetch;

    const fiveHundredRes = await fetchWithBackendRetry(
      "https://example.test/api/test",
      { method: "GET" },
      { retryDelayMs: 1 }
    );
    assert.equal(fiveHundredAttempts, 1);
    assert.equal(fiveHundredRes.status, 500);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N47-E03: /api/auth/session returns 503 on transport failure and preserves upstream 500", async () => {
  const { GET } = await import("../src/app/api/auth/session/route");
  const originalFetch = globalThis.fetch;
  const originalBase = process.env.SKEW_LINE_DOTNET_BASE_URL;

  try {
    process.env.SKEW_LINE_DOTNET_BASE_URL = "https://explicitbackend.com";

    globalThis.fetch = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;

    const req1 = new NextRequest("http://localhost:3000/api/auth/session");
    const res1 = await GET(req1);
    assert.equal(res1.status, 503);
    const body1 = (await res1.json()) as { logged_in: boolean; error?: string };
    assert.equal(body1.logged_in, false);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: "Upstream crash" }), { status: 500 })) as typeof fetch;

    const req2 = new NextRequest("http://localhost:3000/api/auth/session");
    const res2 = await GET(req2);
    assert.equal(res2.status, 500);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalBase === undefined) {
      delete process.env.SKEW_LINE_DOTNET_BASE_URL;
    } else {
      process.env.SKEW_LINE_DOTNET_BASE_URL = originalBase;
    }
  }
});
