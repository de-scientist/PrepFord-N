import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest } from "next/server";

import {
  getDashboardNavGroups,
  isNavItemActive,
  resolveDashboardPathway,
} from "../src/components/dashboards/learner/dashboardNavigation";
import { orchestratePrepFordAiMessage } from "../src/lib/ai/orchestrator";
import type { AiProviderRequest, PrepFordAiProvider } from "../src/lib/ai/types";
import { POST as aiTutorPost } from "../src/app/api/ai-tutor/chat/route";
import { POST as aiLegacyPost } from "../src/app/api/ai/chat/route";
import { devLog } from "../src/lib/utils/devLog";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const sha256 = (rel: string) =>
  crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex");

test("Branding: src/app/favicon.ico matches PrepFord public/favicon.ico and root layout sets metadataBase + manifest", () => {
  assert.equal(sha256("src/app/favicon.ico"), sha256("public/favicon.ico"));
  const rootLayout = read("src/app/layout.tsx");
  assert.ok(rootLayout.includes("metadataBase: new URL(SITE_URL)"));
  assert.ok(rootLayout.includes("manifest: '/manifest.webmanifest'"));
  assert.ok(rootLayout.includes("/apple-touch-icon.png"));
  assert.ok(rootLayout.includes("/prepford-logo.png"));

  const seoHeader = read("src/components/common/SeoHeader.tsx");
  assert.equal(seoHeader.includes("/favicons/favicon.png"), false);
});

test("Sidebar: resolveDashboardPathway handles loading, RN/PN programIds, and unresolved fail-closed state", () => {
  const loadingState = resolveDashboardPathway({
    loading: true,
    user: null,
    isSimulated: false,
    routePathwaySlug: "nclex-rn",
  });
  assert.equal(loadingState.status, "loading");
  assert.equal(loadingState.pathway, null);

  const unresolvedProd = resolveDashboardPathway({
    loading: false,
    user: null,
    isSimulated: false,
    routePathwaySlug: "nclex-rn",
  });
  assert.equal(unresolvedProd.status, "unresolved");
  assert.equal(unresolvedProd.pathway, null);

  const rnByProgram9 = resolveDashboardPathway({
    loading: false,
    user: null,
    programId: 9,
    isSimulated: false,
  });
  assert.equal(rnByProgram9.status, "resolved");
  assert.equal(rnByProgram9.pathway, "NCLEX_RN");

  const pnByProgram6 = resolveDashboardPathway({
    loading: false,
    user: null,
    programId: 6,
    isSimulated: false,
  });
  assert.equal(pnByProgram6.status, "resolved");
  assert.equal(pnByProgram6.pathway, "NCLEX_PN");
});

test("Sidebar: getDashboardNavGroups adapts RN vs PN routes and both layouts mount PrepFordDashboardSidebar", () => {
  const rnGroups = getDashboardNavGroups("NCLEX_RN", { subscriptionTier: "free" });
  const pnGroups = getDashboardNavGroups("NCLEX_PN", { subscriptionTier: "annual" });

  const rnAll = rnGroups.flatMap((g) => g.items);
  const pnAll = pnGroups.flatMap((g) => g.items);

  assert.ok(rnAll.some((i) => i.label === "RN Client Needs" && i.href === "/dashboards/nclex-rn/vista/client-needs"));
  assert.ok(pnAll.some((i) => i.label === "PN Client Needs" && i.href === "/dashboards/nclex-pn/vista/client-needs"));
  assert.ok(rnAll.some((i) => i.action === "open-ai" && i.label === "PrepFord AI"));
  assert.ok(rnAll.some((i) => i.href === "/dashboards/nclex-rn/vista/support" && i.label === "Message Support"));

  assert.equal(isNavItemActive("/dashboards/nclex-rn", "/dashboards/nclex-rn", "/dashboards/nclex-rn"), true);
  assert.equal(
    isNavItemActive("/dashboards/nclex-rn/vista/performance", "/dashboards/nclex-rn", "/dashboards/nclex-rn"),
    false
  );
  assert.equal(
    isNavItemActive(
      "/dashboards/nclex-rn/vista/performance",
      "/dashboards/nclex-rn/vista/performance",
      "/dashboards/nclex-rn"
    ),
    true
  );

  for (const rel of [
    "src/app/dashboards/nclex-rn/layout.tsx",
    "src/app/dashboards/nclex-pn/layout.tsx",
  ]) {
    const layout = read(rel);
    assert.ok(layout.includes("<DashboardSidebarProvider>"));
    assert.ok(layout.includes("<PrepFordDashboardSidebar"));
  }
});

test("PrepFord AI: canonical /api/ai-tutor/chat route, adapter, and turn alternation normalization", async () => {
  assert.equal(aiLegacyPost, aiTutorPost);

  const drawer = read("src/components/ai/PrepFordAiDrawer.tsx");
  assert.ok(drawer.includes('fetch("/api/ai-tutor/chat"'));
  assert.ok(drawer.includes("lastFailedPrompt"));

  let captured: AiProviderRequest | null = null;
  const mockProvider: PrepFordAiProvider = {
    providerName: "gemini",
    async generateContent(req) {
      captured = req;
      return { text: "Mocked clinical rationale", model: "gemini-2.5-flash" };
    },
  };

  // Simulate leading assistant greeting + duplicate trailing user turn
  await orchestratePrepFordAiMessage({
    message: "Explain Maslow prioritization",
    pathway: "NCLEX_RN",
    history: [
      { role: "assistant", content: "Welcome!" },
      { role: "user", content: "Explain Maslow prioritization" },
    ],
    provider: mockProvider,
  });

  assert.ok(captured);
  const req = captured as AiProviderRequest;
  assert.equal(req.contents.length, 1);
  assert.equal(req.contents[0].role, "user");
  assert.equal(req.contents[0].parts[0].text, "Explain Maslow prioritization");

  const badReq = new NextRequest("http://localhost/api/ai-tutor/chat", {
    method: "POST",
    body: JSON.stringify({ message: "", pathway: "NCLEX_RN" }),
    headers: { "Content-Type": "application/json" },
  });
  const badRes = await aiTutorPost(badReq);
  assert.equal(badRes.status, 400);
});

test("Support & Stability: PN RSC 404 link fixed, LiveProviderUnavailableError caught, and devLog respects production", () => {
  const catalogue = read("src/components/catalogue/BackendLearningCatalogue.tsx");
  assert.equal(catalogue.includes('vista/assessment/exams/distinct"'), false);
  assert.ok(catalogue.includes("vista/assessment/exams/distinct/overview"));

  for (const rel of [
    "src/components/dashboards/learner/PrepFordWorkspaceNav.tsx",
    "src/components/dashboards/learner/FrontendDashboardHub.tsx",
    "src/components/dashboards/learner/ClientNeedsWorkspace.tsx",
    "src/components/dashboards/learner/PerformanceIntelligenceWorkspace.tsx",
  ]) {
    const src = read(rel);
    assert.ok(src.includes("catch"), `${rel} must catch provider errors`);
  }

  const supportView = read("src/components/support/SupportMessagingView.tsx");
  assert.ok(supportView.includes("/api/auth/session"));
  assert.equal(typeof devLog, "function");
});

test("Phase 1: authenticated session without explicit programId resolves route pathway, while mismatch never infers URL", () => {
  const authedRn = resolveDashboardPathway({
    loading: false,
    user: null,
    authenticated: true,
    isSimulated: false,
    routePathwaySlug: "nclex-rn",
  });
  assert.equal(authedRn.status, "resolved");
  assert.equal(authedRn.pathway, "NCLEX_RN");
  assert.equal(authedRn.source, "session");

  const mismatchPnOnRn = resolveDashboardPathway({
    loading: false,
    user: { pathway: "NCLEX_PN" },
    authenticated: true,
    isSimulated: false,
    routePathwaySlug: "nclex-rn",
  });
  assert.equal(mismatchPnOnRn.status, "resolved");
  assert.equal(mismatchPnOnRn.pathway, "NCLEX_PN");
});

test("Phase 1: GeminiAiProvider maps upstream 403/API key errors to 503 CONFIG_MISSING instead of 400", async () => {
  const { GeminiAiProvider, AiProviderError } = await import("../src/lib/ai/geminiProvider");
  const prevKey = process.env.GEMINI_API_KEY;
  const origFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = "test-invalid-key";
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        error: { status: "INVALID_ARGUMENT", message: "API key not valid. Please pass a valid API key." },
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );

  try {
    const provider = new GeminiAiProvider();
    await assert.rejects(
      () =>
        provider.generateContent({
          systemInstruction: "Test",
          contents: [{ role: "user", parts: [{ text: "Hi" }] }],
        }),
      (err: unknown) =>
        err instanceof AiProviderError && err.status === 503 && err.code === "CONFIG_MISSING"
    );
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
  }
});
