import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BRAND } from "../src/lib/brand";
import { PrepFordLogo } from "../src/components/brand/PrepFordLogo";
import { Button } from "../src/components/ui/button";
import { Badge } from "../src/components/ui/badge";

const ROOT = process.cwd();

const OFFICIAL_PALETTE = {
  primaryDarkTeal: "#245558",
  secondaryTeal: "#478684",
  deepTeal: "#12353B",
  goldAccent: "#C79C5E",
  lightGold: "#F4DCAE",
  warmBackground: "#FBF9F4",
} as const;

const ROUTE_INVENTORY = [
  // Public & Auth
  "src/app/(web)/page.tsx",
  "src/app/(web)/nclex-rn/page.tsx",
  "src/app/(web)/nclex-pn/page.tsx",
  "src/app/(web)/study-guide/page.tsx",
  "src/app/(web)/auth/login/page.tsx",
  "src/app/(web)/auth/register/page.tsx",
  "src/app/(web)/auth/logout/page.tsx",
  "src/app/(web)/auth/recovery/password/page.tsx",
  "src/app/(web)/auth/recovery/social/page.tsx",
  "src/app/(web)/auth/support/page.tsx",
  "src/app/(web)/features/page.tsx",
  "src/app/(web)/editorial-policy/page.tsx",
  "src/app/(web)/educators/page.tsx",
  // Learner Dashboards & Study Tools
  "src/app/dashboards/nclex-rn/page.tsx",
  "src/app/dashboards/nclex-pn/page.tsx",
  "src/app/dashboards/nclex-rn/vista/learning/subjects/distinct/overview/page.tsx",
  "src/app/dashboards/nclex-pn/vista/learning/subjects/distinct/overview/page.tsx",
  "src/app/dashboards/nclex-rn/vista/learning/subjects/distinct/outline/page.tsx",
  "src/app/dashboards/nclex-pn/vista/learning/subjects/distinct/outline/page.tsx",
  "src/app/dashboards/nclex-rn/vista/assessment/exams/distinct/overview/page.tsx",
  "src/app/dashboards/nclex-pn/vista/assessment/exams/distinct/overview/page.tsx",
  "src/app/dashboards/nclex-rn/vista/assessment/exams/progress/absolute/page.tsx",
  "src/app/dashboards/nclex-pn/vista/assessment/exams/progress/absolute/page.tsx",
  "src/app/dashboards/nclex-rn/vista/assessment/exams/results/distinct/page.tsx",
  "src/app/dashboards/nclex-pn/vista/assessment/exams/results/distinct/page.tsx",
  // Learner Shared Workspaces
  "src/components/dashboards/learner/FrontendDashboardHub.tsx",
  "src/components/dashboards/learner/FlashcardsView.tsx",
  "src/components/dashboards/learner/StudyHubView.tsx",
  "src/components/dashboards/learner/PrepFordWorkspaceNav.tsx",
  "src/components/dashboards/learner/PrepFordDashboardSidebar.tsx",
] as const;

const EXAM_LAYOUTS = [
  "atlas",
  "cascade",
  "classic",
  "generic",
  "glacial",
  "orbit",
  "pulse",
  "zen",
] as const;

const PATHWAYS = [
  { slug: "nclex-rn", label: "NCLEX-RN" },
  { slug: "nclex-pn", label: "NCLEX-PN" },
] as const;

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function readPngDimensions(relPath: string): { width: number; height: number } {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  assert.equal(buf.subarray(1, 4).toString("ascii"), "PNG", `${relPath} must be a valid PNG`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test("N51Y-TOKENS-01: Official PrepFord palette tokens exist in src/lib/brand.ts and src/app/globals.css", () => {
  assert.equal(BRAND.colors.primaryDarkTeal, OFFICIAL_PALETTE.primaryDarkTeal);
  assert.equal(BRAND.colors.secondaryTeal, OFFICIAL_PALETTE.secondaryTeal);
  assert.equal(BRAND.colors.deepTeal, OFFICIAL_PALETTE.deepTeal);
  assert.equal(BRAND.colors.goldAccent, OFFICIAL_PALETTE.goldAccent);
  assert.equal(BRAND.colors.lightGold, OFFICIAL_PALETTE.lightGold);
  assert.equal(BRAND.colors.warmBackground, OFFICIAL_PALETTE.warmBackground);

  const css = readSrc("src/app/globals.css");
  for (const hex of Object.values(OFFICIAL_PALETTE)) {
    assert.ok(css.includes(hex), `globals.css must define official PrepFord token ${hex}`);
  }
  assert.ok(css.includes("--prepford-primary"), "globals.css must define --prepford-primary");
  assert.ok(css.includes("--color-prepford-primary"), "globals.css must expose @theme token --color-prepford-primary");
});

test("N51Y-RENDER-02: PrepFordLogo, Button, and Badge render official PrepFord identity and pathway pills", () => {
  const rnHtml = renderToStaticMarkup(
    React.createElement(PrepFordLogo, { pathwayLabel: "NCLEX-RN", size: "md" })
  );
  assert.ok(rnHtml.includes("PrepFord"), "Rendered PrepFordLogo must contain PrepFord");
  assert.ok(rnHtml.includes("NCLEX-RN"), "Rendered PrepFordLogo must contain NCLEX-RN pill");
  assert.ok(rnHtml.includes("prepford-logo.png"), "Rendered PrepFordLogo must reference /prepford-logo.png");
  assert.equal(rnHtml.includes("Qlex"), false);
  assert.equal(rnHtml.includes("Castoline"), false);

  const pnHtml = renderToStaticMarkup(
    React.createElement(PrepFordLogo, { pathwayLabel: "NCLEX-PN", onDark: true })
  );
  assert.ok(pnHtml.includes("NCLEX-PN"), "Rendered PrepFordLogo must contain NCLEX-PN pill");
  assert.ok(pnHtml.includes("text-white"), "onDark PrepFordLogo must use light text for contrast");

  const btnHtml = renderToStaticMarkup(
    React.createElement(Button, { variant: "prepford" }, "Start Practice")
  );
  assert.ok(btnHtml.includes("#245558"), "PrepFord button variant must use #245558");
  assert.ok(btnHtml.includes("Start Practice"));

  const badgeHtml = renderToStaticMarkup(
    React.createElement(Badge, { variant: "prepford-gold" }, "Gold Tier")
  );
  assert.ok(badgeHtml.includes("#F4DCAE"), "PrepFord gold badge must use #F4DCAE");
  assert.ok(badgeHtml.includes("#12353B"), "PrepFord gold badge must use #12353B text for contrast");
});

test("N51Y-ASSETS-03: Official PrepFord logo and icon assets exist with exact square dimensions", () => {
  const logoDims = readPngDimensions("public/prepford-logo.png");
  assert.equal(logoDims.width, logoDims.height, "prepford-logo.png must have 1:1 aspect ratio");
  assert.equal(logoDims.width, 1200, "prepford-logo.png must be 1200x1200");

  const appleDims = readPngDimensions("public/apple-touch-icon.png");
  assert.equal(appleDims.width, 180);
  assert.equal(appleDims.height, 180);

  const fav32 = readPngDimensions("public/favicon-32x32.png");
  assert.equal(fav32.width, 32);
  assert.equal(fav32.height, 32);

  const fav16 = readPngDimensions("public/favicon-16x16.png");
  assert.equal(fav16.width, 16);
  assert.equal(fav16.height, 16);

  assert.ok(fs.existsSync(path.join(ROOT, "public/favicon.ico")), "public/favicon.ico must exist");
});

test("N51Y-INVENTORY-04: All route inventory files and all 16 RN/PN exam runners exist and have zero customer-facing Qlex/Castoline leaks", () => {
  for (const rel of ROUTE_INVENTORY) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Route inventory file must exist: ${rel}`);
    const src = readSrc(rel);
    assert.doesNotMatch(src, /\bqlex\b/i, `${rel} must not contain Qlex branding`);
    // Allow internal backend API comment in FlashcardsView.tsx
    const stripped = src.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(stripped, /\bcastoline\b/i, `${rel} must not contain customer-facing Castoline branding`);
  }

  for (const pathway of PATHWAYS) {
    for (const layout of EXAM_LAYOUTS) {
      const pageRel = `src/app/web/(livexams)/${pathway.slug}/vista/exam/(layout)/${layout}/page.tsx`;
      const navRel = `src/app/web/(livexams)/${pathway.slug}/vista/exam/(layout)/${layout}/partials/UpperStickyNavBar.tsx`;
      assert.ok(fs.existsSync(path.join(ROOT, pageRel)), `${pageRel} must exist`);
      assert.ok(fs.existsSync(path.join(ROOT, navRel)), `${navRel} must exist`);
    }
  }
});

test("N51Y-AUTH-UI-05: Auth, recovery, logout, and learner account surfaces use PrepFord teal/gold palette instead of generic blue/indigo", () => {
  const checkedFiles = [
    "src/app/(web)/auth/logout/page.tsx",
    "src/app/(web)/auth/recovery/password/page.tsx",
    "src/app/(web)/auth/recovery/social/page.tsx",
    "src/app/(web)/auth/support/page.tsx",
    "src/app/(web)/auth/validate/ValidateClient.tsx",
    "src/components/common/ScrollToTopButton.tsx",
    "src/components/common/dashboards/modals/AccessReminderModals.tsx",
    "src/components/panel/exam/tools/CustomMiniCalculator.tsx",
    "src/app/dashboards/nclex-rn/auth/account/security/2fa/page.tsx",
    "src/app/dashboards/nclex-pn/auth/account/security/2fa/page.tsx",
    "src/app/dashboards/nclex-rn/auth/account/security/password/page.tsx",
    "src/app/dashboards/nclex-pn/auth/account/security/password/page.tsx",
  ];

  for (const rel of checkedFiles) {
    const src = readSrc(rel);
    assert.doesNotMatch(src, /\b(?:bg-blue-600|text-blue-800|bg-indigo-600|text-indigo-600|from-indigo-600)\b/, `${rel} must not use off-brand blue/indigo classes`);
  }
});
