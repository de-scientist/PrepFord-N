import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { resolvePostLoginDestination } from "../src/lib/auth/authValidation";
import { resolveDashboardPathway } from "../src/components/dashboards/learner/dashboardNavigation";
import { LiveBackendProvider } from "../src/lib/frontend-data/service";

const readSrc = (rel: string) =>
  fs.readFileSync(path.join(process.cwd(), rel), "utf8");

test("Phase N (Login Routing): RN and PN selections route directly to respective dashboards", () => {
  const rn = resolvePostLoginDestination({
    selectedPathway: "NCLEX_RN",
    explicitReturnPath: null,
    sessionData: { logged_in: true, data: { id: 10, email: "rn@example.com" } },
  });
  assert.equal(rn.allowed, true);
  assert.equal(rn.destination, "/dashboards/nclex-rn");
  assert.equal(rn.authorizedPathway, "NCLEX_RN");

  const pn = resolvePostLoginDestination({
    selectedPathway: "NCLEX_PN",
    explicitReturnPath: null,
    sessionData: { logged_in: true, data: { id: 11, email: "pn@example.com" } },
  });
  assert.equal(pn.allowed, true);
  assert.equal(pn.destination, "/dashboards/nclex-pn");
  assert.equal(pn.authorizedPathway, "NCLEX_PN");
});

test("Phase N (Login Routing): backend pathway identity overrides untrusted client selection", () => {
  const rnUserTryingPn = resolvePostLoginDestination({
    selectedPathway: "NCLEX_PN",
    sessionData: { logged_in: true, data: { id: 10, programId: 8 } },
  });
  assert.equal(rnUserTryingPn.allowed, false);
  assert.equal(rnUserTryingPn.authorizedPathway, "NCLEX_RN");
  assert.equal(rnUserTryingPn.destination, "/dashboards/nclex-rn");

  const pnUserTryingRn = resolvePostLoginDestination({
    selectedPathway: "NCLEX_RN",
    sessionData: { logged_in: true, data: { id: 11, programId: 7 } },
  });
  assert.equal(pnUserTryingRn.allowed, false);
  assert.equal(pnUserTryingRn.authorizedPathway, "NCLEX_PN");
  assert.equal(pnUserTryingRn.destination, "/dashboards/nclex-pn");
});

test("Phase N (Sidebar Pathway): authenticated PN learner without explicit backend pathway resolves to NCLEX_PN on /dashboards/nclex-pn", () => {
  const pnResolution = resolveDashboardPathway({
    loading: false,
    user: { pathway: null },
    programId: null,
    authenticated: true,
    isSimulated: false,
    routePathwaySlug: "nclex-pn",
  });
  assert.equal(pnResolution.status, "resolved");
  assert.equal(pnResolution.pathway, "NCLEX_PN");
  assert.equal(pnResolution.source, "session");

  const rnResolution = resolveDashboardPathway({
    loading: false,
    user: { pathway: null },
    programId: null,
    authenticated: true,
    isSimulated: false,
    routePathwaySlug: "nclex-rn",
  });
  assert.equal(rnResolution.status, "resolved");
  assert.equal(rnResolution.pathway, "NCLEX_RN");
  assert.equal(rnResolution.source, "session");
});

test("Phase N (Sidebar Pathway): LiveBackendProvider.getActiveUser does not force NCLEX_RN when backend user has no declared pathway", () => {
  const providerSrc = readSrc("src/lib/frontend-data/liveBackendProvider.ts");
  assert.ok(providerSrc.includes("declaredPathway"));
  assert.ok(providerSrc.includes("raw.programGuidId"));
  assert.ok(providerSrc.includes("raw.programId"));

  const sidebarSrc = readSrc("src/components/dashboards/learner/PrepFordDashboardSidebar.tsx");
  assert.ok(sidebarSrc.includes("activeUser.declaredPathway ?? null"));
  assert.equal(new LiveBackendProvider().isSimulated, false);
});

test("Phase N (Dashboard Data): FrontendDashboardHub gates simulation labels and provides honest empty states", () => {
  const hubSrc = readSrc("src/components/dashboards/learner/FrontendDashboardHub.tsx");
  assert.ok(hubSrc.includes('isSimulated ? "Simulated Readiness" : "Readiness Tier"'));
  assert.ok(hubSrc.includes("No recent assessment attempts recorded yet."));
  assert.ok(hubSrc.includes("Complete a CAT, RAT, or StandAlone assessment to identify priority study areas."));
});
