import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { BRAND } from "../src/lib/brand";
import { APP_NAME, APP_TITLE } from "../src/lib/config/config";
import { SITE_LINKS } from "../src/lib/config/siteLinks";
import { isExcludedNonNclexPath } from "../src/lib/config/nclexRouteBoundary";
import { DevFixtureProvider } from "../src/lib/frontend-data/devFixtureProvider";
import { computeReadinessTier } from "../src/lib/frontend-data/service";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import manifest from "../src/app/manifest";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("Phase K.1 (BRAND-01): Established brand is consistently PrepFord NCLEX with approved logo asset", () => {
  assert.equal(BRAND.name, "PrepFord NCLEX");
  assert.equal(BRAND.fullName, "PrepFord NCLEX");
  assert.equal(BRAND.logo.assetPath, "/prepford-logo.png");
  assert.equal(APP_NAME, "PrepFord NCLEX");
  assert.equal(APP_TITLE, "PrepFord NCLEX");
  assert.ok(fs.existsSync(path.join(ROOT, "public/prepford-logo.png")));

  // AuthSplitLayout, RN Navbar, PN Navbar, WorkspaceNav use approved logo, not broken /logo.png or /logo-dark.png
  for (const rel of [
    "src/components/auth/AuthSplitLayout.tsx",
    "src/components/dashboards/learner/PrepFordWorkspaceNav.tsx",
    "src/app/dashboards/nclex-rn/includes/navbar/Navbar.tsx",
    "src/app/dashboards/nclex-pn/includes/navbar/Navbar.tsx",
  ]) {
    const content = read(rel);
    assert.equal(content.includes('"/logo.png"'), false, `${rel} must not reference broken /logo.png`);
    assert.equal(content.includes("/logo/logo-dark.png"), false, `${rel} must not reference missing /logo/logo-dark.png`);
    assert.ok(
      content.includes("/prepford-logo.png") || content.includes("BRAND.logo.assetPath"),
      `${rel} must reference approved PrepFord logo`
    );
  }
});

test("Phase K.1 (ADMIN-01): Admin Dashboard, AdminConsoleWorkspace, and admin personas are completely removed", () => {
  assert.equal(fs.existsSync(path.join(ROOT, "src/app/dashboards/admin/page.tsx")), false);
  assert.equal(fs.existsSync(path.join(ROOT, "src/components/admin/AdminConsoleWorkspace.tsx")), false);
  assert.equal(isExcludedNonNclexPath("/dashboards/admin"), true);
  assert.equal(isExcludedNonNclexPath("/admin"), true);

  const nav = read("src/components/dashboards/learner/PrepFordWorkspaceNav.tsx");
  assert.equal(nav.includes("/dashboards/admin"), false);
  assert.equal(nav.includes("Admin Console"), false);

  const devAuth = read("src/components/auth/DevAuthQuickPanel.tsx");
  assert.equal(devAuth.includes("/dashboards/admin"), false);
  assert.equal(devAuth.includes("Admin Console"), false);
  assert.ok(devAuth.includes("NODE_ENV !== \"production\""), "DevAuthQuickPanel must be gated out of production");
});

test("Phase K.1 (SCOPE-01): No 'All Nursing Programs' or combined programme selector remains", () => {
  const pubNav = read("src/app/(web)/includes/navbar/index.tsx");
  assert.equal(pubNav.includes("All Nursing Programs"), false);
  assert.equal(pubNav.includes("/pages/entrance"), false);

  const pubFooter = read("src/app/(web)/includes/footer/index.tsx");
  assert.equal(pubFooter.includes("/pages/entrance"), false);
  assert.equal(pubFooter.includes("All Nursing"), false);

  const entrance = read("src/app/(web)/pages/entrance/page.tsx");
  assert.ok(entrance.includes('redirect("/#nursing-pathways")'));

  assert.ok(SITE_LINKS.every((l) => !l.href.includes("/pages/entrance")));
  assert.ok(SITE_LINKS.every((l) => !l.href.startsWith("/dashboards/")));
  assert.ok(SITE_LINKS.every((l) => !l.href.startsWith("/auth/")));
});

test("Phase K.1 (RAT-01): RAT 4-tier thresholds pass exact boundary and adjacent value checks", () => {
  assert.equal(computeReadinessTier(0), "Low");
  assert.equal(computeReadinessTier(54), "Low");
  assert.equal(computeReadinessTier(54.9), "Low");
  assert.equal(computeReadinessTier(55), "Borderline");
  assert.equal(computeReadinessTier(55.1), "Borderline");
  assert.equal(computeReadinessTier(64), "Borderline");
  assert.equal(computeReadinessTier(64.9), "Borderline");
  assert.equal(computeReadinessTier(65), "High");
  assert.equal(computeReadinessTier(65.1), "High");
  assert.equal(computeReadinessTier(74), "High");
  assert.equal(computeReadinessTier(74.9), "High");
  assert.equal(computeReadinessTier(75), "Very High");
  assert.equal(computeReadinessTier(75.1), "Very High");
  assert.equal(computeReadinessTier(100), "Very High");
});

test("Phase K.1 (ISO-01): Complete RN vs PN pathway isolation across all learner datasets", async () => {
  const provider = new DevFixtureProvider();
  const [rnSubs, pnSubs, rnAttempts, pnAttempts, rnDecks, pnDecks, rnNotes, pnNotes, rnVideos, pnVideos] =
    await Promise.all([
      provider.listSubjects("NCLEX_RN"),
      provider.listSubjects("NCLEX_PN"),
      provider.listAttempts("NCLEX_RN"),
      provider.listAttempts("NCLEX_PN"),
      provider.listFlashcardDecks("NCLEX_RN"),
      provider.listFlashcardDecks("NCLEX_PN"),
      provider.listNotes("NCLEX_RN"),
      provider.listNotes("NCLEX_PN"),
      provider.listVideos("NCLEX_RN"),
      provider.listVideos("NCLEX_PN"),
    ]);

  assert.ok(rnSubs.every((s) => s.pathway === "NCLEX_RN"));
  assert.ok(pnSubs.every((s) => s.pathway === "NCLEX_PN"));
  assert.ok(rnAttempts.every((a) => a.pathway === "NCLEX_RN"));
  assert.ok(pnAttempts.every((a) => a.pathway === "NCLEX_PN"));
  assert.ok(rnDecks.every((d) => d.pathway === "NCLEX_RN"));
  assert.ok(pnDecks.every((d) => d.pathway === "NCLEX_PN"));
  assert.ok(rnNotes.every((n) => n.pathway === "NCLEX_RN"));
  assert.ok(pnNotes.every((n) => n.pathway === "NCLEX_PN"));
  assert.ok(rnVideos.every((v) => v.pathway === "NCLEX_RN"));
  assert.ok(pnVideos.every((v) => v.pathway === "NCLEX_PN"));
});

test("Phase K.1 (ARCH-01): UI components never import devFixtureProvider or devFixtures directly", () => {
  const runner = read("src/components/assessments/FrontendExamRunner.tsx");
  const hub = read("src/components/dashboards/learner/FrontendDashboardHub.tsx");
  assert.equal(runner.includes("devFixtureProvider"), false);
  assert.equal(runner.includes("devFixtures"), false);
  assert.equal(hub.includes("devFixtureProvider"), false);
  assert.equal(hub.includes("devFixtures"), false);
});

test("Phase K.1 (SEO-01): robots.ts, sitemap.ts, manifest.ts, and private route noindex boundaries are valid", () => {
  const r = robots();
  const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
  const disallowed = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
  assert.ok(disallowed.includes("/dashboards/"));
  assert.ok(disallowed.includes("/auth/"));
  assert.ok(disallowed.includes("/api/"));
  assert.ok(disallowed.includes("/admin"));

  const sm = sitemap();
  assert.ok(sm.length >= 8);
  for (const entry of sm) {
    assert.equal(entry.url.includes("/dashboards/"), false, `Sitemap must not include private route ${entry.url}`);
    assert.equal(entry.url.includes("/auth/"), false, `Sitemap must not include auth route ${entry.url}`);
    assert.equal(entry.url.includes("/admin"), false, `Sitemap must not include admin route ${entry.url}`);
  }

  const mf = manifest();
  assert.equal(mf.name, "PrepFord NCLEX");

  // Private layouts enforce noindex
  assert.ok(read("src/app/dashboards/nclex-rn/layout.tsx").includes("index: false"));
  assert.ok(read("src/app/dashboards/nclex-pn/layout.tsx").includes("index: false"));
  assert.ok(read("src/app/(web)/auth/layout.tsx").includes("index: false"));

  // GEO/AEO FAQ section present on homepage
  assert.ok(read("src/app/(web)/pages/home/home.tsx").includes("GeoAeoFaqSection"));
  assert.ok(read("src/components/home/geo-aeo-faq.tsx").includes("FAQPage"));
});
