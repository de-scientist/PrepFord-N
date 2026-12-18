import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  buildPrepFordDestinationGuide,
  getPrepFordDestinations,
  resolvePrepFordAiLink,
  sanitizePrepFordHref,
} from "@/lib/ai/routeRegistry";
import { orchestratePrepFordAiMessage } from "@/lib/ai/orchestrator";
import { executeApprovedAiAction } from "@/lib/ai/actionLayer";
import {
  getDashboardNavGroups,
  isNavItemActive,
} from "@/components/dashboards/learner/dashboardNavigation";

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

// ---------------------------------------------------------------------------
// Phase B: PrepFord AI Link Generation & Safety
// ---------------------------------------------------------------------------

test("Phase N.1 (AI-LINK-01): resolves verified internal RN and PN links and canonical prepford.com URLs", () => {
  const rnStudy = resolvePrepFordAiLink("/dashboards/nclex-rn/vista/study/hub", "NCLEX_RN");
  assert.deepEqual(rnStudy, {
    kind: "internal",
    href: "/dashboards/nclex-rn/vista/study/hub",
    defaultLabel: "Study Library",
  });

  const pnCatCanonical = resolvePrepFordAiLink(
    "https://www.prepford.com/dashboards/nclex-pn/vista/assessment/cat",
    "NCLEX_PN"
  );
  assert.deepEqual(pnCatCanonical, {
    kind: "internal",
    href: "/dashboards/nclex-pn/vista/assessment/cat",
    defaultLabel: "CAT Simulator",
  });

  const rnPerf = resolvePrepFordAiLink("/dashboards/nclex-rn/vista/performance", "NCLEX_RN");
  assert.equal(rnPerf.kind, "internal");
  if (rnPerf.kind === "internal") {
    assert.equal(rnPerf.defaultLabel, "Performance Analytics");
  }
});

test("Phase N.1 (AI-LINK-02): allows safe external https links and blocks unsafe protocols, unknown routes, and restricted paths", () => {
  const ext = resolvePrepFordAiLink("https://www.ncsbn.org/nclex", "NCLEX_RN");
  assert.deepEqual(ext, {
    kind: "external",
    href: "https://www.ncsbn.org/nclex",
  });

  const jsUrl = resolvePrepFordAiLink("javascript:alert(1)", "NCLEX_RN");
  assert.deepEqual(jsUrl, { kind: "blocked", reason: "unsafe-protocol" });

  const dataUrl = resolvePrepFordAiLink("data:text/html,<script>alert(1)</script>", "NCLEX_RN");
  assert.deepEqual(dataUrl, { kind: "blocked", reason: "unsafe-protocol" });

  const protoRelative = resolvePrepFordAiLink("//evil.example.com/phish", "NCLEX_RN");
  assert.deepEqual(protoRelative, { kind: "blocked", reason: "unsafe-protocol" });
  assert.equal(sanitizePrepFordHref("//evil.example.com"), null);

  const unknown = resolvePrepFordAiLink("/page", "NCLEX_RN");
  assert.deepEqual(unknown, { kind: "blocked", reason: "unknown-route" });

  const restrictedApi = resolvePrepFordAiLink("/api/auth/session", "NCLEX_RN");
  assert.deepEqual(restrictedApi, { kind: "blocked", reason: "restricted-route" });

  const restrictedAdmin = resolvePrepFordAiLink("/admin/users", "NCLEX_RN");
  assert.deepEqual(restrictedAdmin, { kind: "blocked", reason: "restricted-route" });
});

test("Phase N.1 (AI-LINK-03): enforces RN/PN pathway isolation and authentication guards", () => {
  const crossPn = resolvePrepFordAiLink("/dashboards/nclex-pn/vista/study/hub", "NCLEX_RN");
  assert.deepEqual(crossPn, { kind: "blocked", reason: "cross-pathway" });

  const crossRn = resolvePrepFordAiLink("/dashboards/nclex-rn/vista/study/hub", "NCLEX_PN");
  assert.deepEqual(crossRn, { kind: "blocked", reason: "cross-pathway" });

  const unauthProtected = resolvePrepFordAiLink(
    "/dashboards/nclex-rn/vista/study/hub",
    "NCLEX_RN",
    { authenticated: false }
  );
  assert.deepEqual(unauthProtected, { kind: "blocked", reason: "unauthenticated" });

  const unauthPublic = resolvePrepFordAiLink("/nclex-rn", "NCLEX_RN", {
    authenticated: false,
  });
  assert.equal(unauthPublic.kind, "internal");

  const unauthGuide = getPrepFordDestinations("NCLEX_RN", { authenticated: false });
  assert.ok(unauthGuide.every((d) => !d.requiresAuth));
});

test("Phase N.1 (AI-LINK-04): orchestrator system prompt includes pathway-specific link instructions and destinations", async () => {
  let capturedSystem = "";
  const mockProvider = {
    providerName: "mock",
    async generateContent(req: { systemInstruction: string }) {
      capturedSystem = req.systemInstruction;
      return {
        text: "Review [Study Library](/dashboards/nclex-pn/vista/study/hub).",
        model: "mock-model",
      };
    },
  };

  const result = await orchestratePrepFordAiMessage({
    message: "Where can I study?",
    pathway: "NCLEX_PN",
    provider: mockProvider,
  });

  assert.ok(capturedSystem.includes("CRITICAL NAVIGATION & LINK RULE"));
  assert.ok(capturedSystem.includes("/dashboards/nclex-pn/vista/study/hub"));
  assert.ok(!capturedSystem.includes("/dashboards/nclex-rn/vista/study/hub"));
  assert.ok(result.reply.includes("[Study Library](/dashboards/nclex-pn/vista/study/hub)"));

  const rnGuide = buildPrepFordDestinationGuide("NCLEX_RN");
  assert.ok(rnGuide.includes("/dashboards/nclex-rn/vista/assessment/cat"));
  assert.ok(!rnGuide.includes("/dashboards/nclex-pn/"));
});

test("Phase N.1 (AI-LINK-05): navigate_resource action validates against route registry and fails closed on cross-pathway navigation", async () => {
  const navigated: string[] = [];
  const crossRes = await executeApprovedAiAction({
    action: {
      id: "act_nav_1",
      type: "navigate_resource",
      title: "Open PN CAT",
      summary: "Navigate",
      pathway: "NCLEX_RN",
      payload: { path: "/dashboards/nclex-pn/vista/assessment/cat" },
      status: "pending",
    },
    accountId: "user-1",
    activePathway: "NCLEX_RN",
    explicitlyApproved: true,
    executedActionIds: new Set(),
    onNavigate: (p) => navigated.push(p),
  });

  assert.equal(crossRes.ok, false);
  assert.equal(crossRes.status, "failed");
  assert.equal(navigated.length, 0);

  const validRes = await executeApprovedAiAction({
    action: {
      id: "act_nav_2",
      type: "navigate_resource",
      title: "Open RN Study Library",
      summary: "Navigate",
      pathway: "NCLEX_RN",
      payload: { path: "/dashboards/nclex-rn/vista/study/hub" },
      status: "pending",
    },
    accountId: "user-1",
    activePathway: "NCLEX_RN",
    explicitlyApproved: true,
    executedActionIds: new Set(),
    onNavigate: (p) => navigated.push(p),
  });

  assert.equal(validRes.ok, true);
  assert.equal(navigated[0], "/dashboards/nclex-rn/vista/study/hub");
});

test("Phase N.1 (AI-LINK-06): MarkdownRenderer uses Next.js Link without dangerouslySetInnerHTML", () => {
  const src = readRepoFile("src/components/ai/MarkdownRenderer.tsx");
  assert.ok(src.includes('import Link from "next/link"'));
  assert.ok(src.includes("resolvePrepFordAiLink"));
  assert.equal(src.includes("dangerouslySetInnerHTML"), false);
});

// ---------------------------------------------------------------------------
// Phase C: Learner Sidebar Navigation Audit
// ---------------------------------------------------------------------------

test("Phase N.1 (SIDEBAR-01): every RN and PN sidebar item resolves to an existing page.tsx or open-ai action", () => {
  for (const pathway of ["NCLEX_RN", "NCLEX_PN"] as const) {
    const groups = getDashboardNavGroups(pathway, { subscriptionTier: "free" });
    const expectedSlug = pathway === "NCLEX_RN" ? "nclex-rn" : "nclex-pn";
    const items = groups.flatMap((g) => g.items);

    assert.ok(items.length >= 18, `${pathway} should have all 18 sidebar items`);

    for (const item of items) {
      if (item.action === "open-ai") {
        assert.equal(item.id, "prepford-ai");
        continue;
      }
      assert.ok(item.href, `Sidebar item ${item.id} must have href`);
      assert.ok(
        item.href.startsWith(`/dashboards/${expectedSlug}`),
        `${item.id} href ${item.href} must belong to ${expectedSlug}`
      );
      const pageFile = path.join(ROOT, "src", "app", item.href.slice(1), "page.tsx");
      assert.ok(
        fs.existsSync(pageFile),
        `Route file must exist for sidebar item ${item.id}: ${pageFile}`
      );
    }
  }
});

test("Phase N.1 (SIDEBAR-02): isNavItemActive matches exact home, sub-routes, and activeMatchPrefixes accurately", () => {
  const rnBase = "/dashboards/nclex-rn";
  const groups = getDashboardNavGroups("NCLEX_RN");
  const items = groups.flatMap((g) => g.items);
  const reportsItem = items.find((i) => i.id === "exam-reports")!;
  const subjectsItem = items.find((i) => i.id === "subjects")!;

  assert.equal(isNavItemActive(rnBase, rnBase, rnBase), true);
  assert.equal(isNavItemActive(`${rnBase}/vista/study/hub`, rnBase, rnBase), false);

  assert.equal(
    isNavItemActive(
      `${rnBase}/vista/assessment/exams/reports/distinct`,
      reportsItem.href,
      rnBase,
      reportsItem.activeMatchPrefixes
    ),
    true
  );
  assert.equal(
    isNavItemActive(
      `${rnBase}/vista/learning/subjects/absolute/overview`,
      subjectsItem.href,
      rnBase,
      subjectsItem.activeMatchPrefixes
    ),
    true
  );
});

// ---------------------------------------------------------------------------
// Phase D: Internal Development-Mode Messaging Removal
// ---------------------------------------------------------------------------

test("Phase N.1 (DEV-MSG-01): DevSimulationBanner is gated out of production and live mode", () => {
  const stateViews = readRepoFile("src/components/ui/state-views.tsx");
  assert.ok(stateViews.includes('process.env.NODE_ENV === "production" || !getFrontendDataService().isSimulated'));
  assert.equal(stateViews.includes("Phase K"), false);
  assert.equal(stateViews.includes("Backend integration is paused"), false);
  assert.equal(stateViews.includes("Frontend Development Mode"), false);
  assert.equal(stateViews.includes("isolated local development provider"), false);
});

test("Phase N.1 (DEV-MSG-02): learner-facing UI components and app pages contain zero Phase K or paused-backend notices", () => {
  const forbidden = [
    "Phase K",
    "Backend integration is paused",
    "Frontend Development Mode",
    "isolated local development provider",
  ];

  const scanDirs = [
    path.join(ROOT, "src", "components"),
    path.join(ROOT, "src", "app"),
  ];

  const walk = (dir: string, out: string[] = []): string[] => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, out);
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        out.push(full);
      }
    }
    return out;
  };

  for (const dir of scanDirs) {
    for (const file of walk(dir)) {
      const content = fs.readFileSync(file, "utf8");
      for (const term of forbidden) {
        assert.equal(
          content.includes(term),
          false,
          `Forbidden internal dev-mode string "${term}" found in ${path.relative(ROOT, file)}`
        );
      }
    }
  }
});
