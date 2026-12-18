import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { executeApprovedAiAction } from "@/lib/ai/actionLayer";
import { resolvePrepFordAiLink } from "@/lib/ai/routeRegistry";

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("Phase N.2 (N2-01): navigate_resource rejects invalid, unknown, unsafe, cross-pathway, and unauthenticated routes", async () => {
  const navigated: string[] = [];
  const cases = [
    { id: "n2_nav_unknown", path: "/nonexistent-route", pathway: "NCLEX_RN" as const, authenticated: true },
    { id: "n2_nav_js", path: "javascript:alert(1)", pathway: "NCLEX_RN" as const, authenticated: true },
    { id: "n2_nav_rn_in_pn", path: "/dashboards/nclex-rn/vista/study/hub", pathway: "NCLEX_PN" as const, authenticated: true },
    { id: "n2_nav_pn_in_rn", path: "/dashboards/nclex-pn/vista/study/hub", pathway: "NCLEX_RN" as const, authenticated: true },
    { id: "n2_nav_unauth", path: "/dashboards/nclex-rn/vista/study/hub", pathway: "NCLEX_RN" as const, authenticated: false },
  ];

  for (const c of cases) {
    const res = await executeApprovedAiAction({
      action: {
        id: c.id,
        type: "navigate_resource",
        title: "Navigate",
        summary: "Navigate",
        pathway: c.pathway,
        payload: { path: c.path },
        status: "pending",
      },
      accountId: "user-1",
      activePathway: c.pathway,
      authenticated: c.authenticated,
      explicitlyApproved: true,
      executedActionIds: new Set(),
      onNavigate: (p) => navigated.push(p),
    });

    assert.equal(res.ok, false, `Expected failure for ${c.id}`);
    assert.equal(res.status, "failed");
  }

  assert.equal(navigated.length, 0);

  // Also verify vbscript: and file: rejection in resolvePrepFordAiLink
  assert.deepEqual(resolvePrepFordAiLink("vbscript:msgbox(1)", "NCLEX_RN"), {
    kind: "blocked",
    reason: "unsafe-protocol",
  });
  assert.deepEqual(resolvePrepFordAiLink("file:///etc/passwd", "NCLEX_RN"), {
    kind: "blocked",
    reason: "unsafe-protocol",
  });
});

test("Phase N.2 (N2-01): PrepFordAiDrawer tracks real isAuthenticated state and closes on AI navigation", () => {
  const src = readRepoFile("src/components/ai/PrepFordAiDrawer.tsx");
  assert.ok(src.includes("setIsAuthenticated(Boolean(u))"));
  assert.ok(src.includes("authenticated={isAuthenticated}"));
  assert.ok(src.includes("authenticated: isAuthenticated"));
  assert.ok(src.includes("closeAi()"));
});

test("Phase N.2 (N2-02): PerformanceIntelligenceWorkspace gates listQuestions behind svc.isSimulated", () => {
  const src = readRepoFile("src/components/dashboards/learner/PerformanceIntelligenceWorkspace.tsx");
  assert.ok(src.includes("svc.isSimulated"));
  assert.equal(
    src.includes("Promise.all([svc.listAttempts(pathway), svc.listQuestions(pathway)])"),
    false
  );
});

test("Phase N.2 (N2-03): SubscriptionsWorkspace and SupportFeedbackWorkspace gate dev-preview labels and actions", () => {
  const subs = readRepoFile("src/components/account/SubscriptionsWorkspace.tsx");
  assert.ok(subs.includes("isSimulated ? \"Current Preview Plan:\" : \"Current Plan:\""));
  assert.ok(subs.includes("Compare &amp; Subscribe"));

  const support = readRepoFile("src/components/account/SupportFeedbackWorkspace.tsx");
  assert.ok(support.includes("isSimulated ? \"Simulated Ticket Recorded\" : \"Support Ticket Recorded\""));
  assert.ok(support.includes("catch (err)"));
});
