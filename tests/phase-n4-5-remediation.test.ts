import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  getDashboardNavGroups,
  isNavItemActive,
} from "../src/components/dashboards/learner/dashboardNavigation";
import {
  buildSeekHref,
  resolveSeekDashboard,
} from "../src/components/search/seekBrandConfig";
import { resolveSafeReturnPath } from "../src/lib/auth/authValidation";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("Phase N.4.5 (Workstream A): Every RN and PN sidebar nav item maps to an existing page.tsx route", () => {
  for (const pathway of ["NCLEX_RN", "NCLEX_PN"] as const) {
    const groups = getDashboardNavGroups(pathway, { subscriptionTier: "free" });
    for (const group of groups) {
      for (const item of group.items) {
        if (item.action === "open-ai") continue;
        assert.ok(item.href, `Item ${item.id} must have an href`);
        const relRoute = item.href.replace(/^\//, "");
        const pageFile = path.join(ROOT, "src", "app", relRoute, "page.tsx");
        assert.ok(
          fs.existsSync(pageFile),
          `Missing page.tsx for ${pathway} sidebar item '${item.id}' at ${pageFile}`
        );
      }
    }
  }
});

test("Phase N.4.5 (Workstream A): isNavItemActive highlights exact dashboard home and nested prefixes", () => {
  assert.equal(isNavItemActive("/dashboards/nclex-rn", "/dashboards/nclex-rn", "/dashboards/nclex-rn"), true);
  assert.equal(isNavItemActive("/dashboards/nclex-rn/vista/performance", "/dashboards/nclex-rn", "/dashboards/nclex-rn"), false);
  assert.equal(
    isNavItemActive(
      "/dashboards/nclex-pn/vista/assessment/exams/results/distinct",
      "/dashboards/nclex-pn/vista/assessment/exams/reports/absolute",
      "/dashboards/nclex-pn",
      ["/dashboards/nclex-pn/vista/assessment/exams/reports", "/dashboards/nclex-pn/vista/assessment/exams/results"]
    ),
    true
  );
});

test("Phase N.4.5 (Workstream C): Primary learner dashboard identity card uses light-mode PrepFord palette with dark-mode support", () => {
  const hub = readSrc("src/components/dashboards/learner/FrontendDashboardHub.tsx");
  assert.match(hub, /bg-gradient-to-br from-white via-\[#F1F6F4\]/);
  assert.match(hub, /text-\[#193B42\]/);
  assert.match(hub, /bg-\[#0A6265\]/);
  assert.match(hub, /dark:from-\[#193B42\]/);
  assert.doesNotMatch(hub, /machokombo/i, "Learner identity must remain dynamic");
});

test("Phase N.4.5 (Workstream D): Message Support is integrated in homepage navbar, homepage floating widget, and dashboard navbar (not dashboard floating)", () => {
  const webNav = readSrc("src/app/(web)/includes/navbar/index.tsx");
  const homePage = readSrc("src/app/(web)/pages/home/home.tsx");
  const workspaceNav = readSrc("src/components/dashboards/learner/PrepFordWorkspaceNav.tsx");
  const rnLayout = readSrc("src/app/dashboards/nclex-rn/layout.tsx");
  const pnLayout = readSrc("src/app/dashboards/nclex-pn/layout.tsx");

  assert.match(webNav, /homepage-navbar-support-link/);
  assert.match(webNav, /href="\/auth\/support"/);
  assert.match(homePage, /FloatingSupportWidget/);
  assert.match(workspaceNav, /workspace-support-link/);
  assert.match(workspaceNav, /\$\{base\}\/vista\/support/);
  assert.doesNotMatch(rnLayout, /FloatingSupportWidget/);
  assert.doesNotMatch(pnLayout, /FloatingSupportWidget/);
  assert.match(rnLayout, /PrepFordAiDrawer/);
  assert.match(pnLayout, /PrepFordAiDrawer/);
});

test("Phase N.4.5 (Workstream E): Dashboard login pages use PrepFordLoginForm and preserve safe return URLs", () => {
  const rnLogin = readSrc("src/app/dashboards/nclex-rn/auth/login/page.tsx");
  const pnLogin = readSrc("src/app/dashboards/nclex-pn/auth/login/page.tsx");
  const gate = readSrc("src/components/common/dashboards/modals/DashboardsAccessGate.tsx");
  const guard = readSrc("src/components/common/dashboards/modals/useExamAccessGuard.tsx");

  assert.match(rnLogin, /PrepFordLoginForm/);
  assert.match(pnLogin, /PrepFordLoginForm/);
  assert.doesNotMatch(rnLogin, /castoline|loginFoto\.jpg|Welcome to/i);
  assert.doesNotMatch(pnLogin, /castoline|loginFoto\.jpg|Welcome to/i);
  assert.match(gate, /\/auth\/login\?next=/);
  assert.match(guard, /\/auth\/login\?next=/);

  // Open redirect protection
  assert.equal(resolveSafeReturnPath("https://evil.com", "/dashboards/nclex-rn"), "/dashboards/nclex-rn");
  assert.equal(resolveSafeReturnPath("//evil.com", "/dashboards/nclex-pn"), "/dashboards/nclex-pn");
  assert.equal(resolveSafeReturnPath("/dashboards/nclex-pn/vista/performance", "/dashboards/nclex-rn"), "/dashboards/nclex-pn/vista/performance");
});

test("Phase N.4.5 (Workstream F): Global search routes RN/PN exams to PrepFord exam sessions and exam navbars use PrepFord logo", () => {
  assert.equal(
    resolveSeekDashboard({ guidId: "e1", name: "RN Readiness 1", segment: "NCLEX_RN" }),
    "nclex-rn"
  );
  assert.equal(
    resolveSeekDashboard({ guidId: "e2", name: "PN Readiness 1", segment: "NCLEX_PN" }),
    "nclex-pn"
  );
  assert.equal(
    buildSeekHref("exam", { guidId: "exam-123", name: "PN Pharmacology", programName: "NCLEX PN" }, "Practice"),
    "/web/nclex-pn/vista/exam/generic?mode=Practice&identifier=exam-123"
  );
  assert.equal(
    buildSeekHref("exam", { guidId: "exam-456", name: "RN Cardiology", programName: "NCLEX RN" }, "Exam"),
    "/web/nclex-rn/vista/exam/generic?mode=Exam&identifier=exam-456"
  );

  for (const slug of ["nclex-rn", "nclex-pn"]) {
    for (const layout of ["generic", "atlas", "cascade", "classic", "glacial", "orbit", "pulse", "zen"]) {
      const upperNav = readSrc(
        `src/app/web/(livexams)/${slug}/vista/exam/(layout)/${layout}/partials/UpperStickyNavBar.tsx`
      );
      assert.doesNotMatch(upperNav, /\/logo\/logo(-dark)?\.png/, `${slug}/${layout} must not use legacy /logo/logo.png`);
      assert.match(upperNav, /\/prepford-logo\.png/, `${slug}/${layout} must use /prepford-logo.png`);
    }
  }
});
