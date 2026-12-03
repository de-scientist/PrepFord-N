import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("Phase K.2 (K2-NET-01): useCurrentSystemUser and auth pages skip unauthenticated BFF polling in frontend-only mode", () => {
  const hook = read("src/lib/hooks/users/account/current/useCurrentSystemUser.tsx");
  assert.ok(
    hook.includes("getFrontendDataService().isSimulated"),
    "useCurrentSystemUser must check getFrontendDataService().isSimulated before polling BFF"
  );
  assert.ok(
    hook.includes('userService<SystemUser>('),
    "Real backend userService fetch path must remain intact when isSimulated is false"
  );

  for (const rel of [
    "src/app/(web)/auth/login/page.tsx",
    "src/app/(web)/auth/register/page.tsx",
  ]) {
    const content = read(rel);
    assert.ok(
      content.includes("getFrontendDataService().isSimulated"),
      `${rel} must skip session.check() BFF polling in simulated frontend-only mode`
    );
  }
});

test("Phase K.2 (K2-LAYOUT-01): RN & PN dashboard layouts remove legacy overlapping sidebars/navbar and keep single workspace header", () => {
  for (const rel of [
    "src/app/dashboards/nclex-rn/layout.tsx",
    "src/app/dashboards/nclex-pn/layout.tsx",
  ]) {
    const content = read(rel);
    assert.equal(content.includes("<LeftSidebar"), false, `${rel} must not mount legacy overlapping LeftSidebar`);
    assert.equal(content.includes("<RightSidebar"), false, `${rel} must not mount legacy RightSidebar`);
    assert.equal(content.includes("<Navbar"), false, `${rel} must not mount duplicate legacy Navbar`);
    assert.ok(content.includes("<PrepFordWorkspaceNav"), `${rel} must mount PrepFordWorkspaceNav`);
  }
});

test("Phase K.2 (K2-TITLE-01): Auth, RN, and PN layouts do not double-prefix PrepFord NCLEX in document titles", () => {
  const authLayout = read("src/app/(web)/auth/layout.tsx");
  assert.equal(authLayout.includes("${APP_NAME} | Candidate Sign In"), false);
  assert.ok(authLayout.includes('default: "Candidate Sign In"'));

  const rnLayout = read("src/app/dashboards/nclex-rn/layout.tsx");
  assert.equal(rnLayout.includes("${APP_TITLE} | NCLEX-RN Dashboard"), false);
  assert.ok(rnLayout.includes('default: "NCLEX-RN Dashboard"'));

  const pnLayout = read("src/app/dashboards/nclex-pn/layout.tsx");
  assert.equal(pnLayout.includes("${APP_TITLE} | NCLEX-PN Dashboard"), false);
  assert.ok(pnLayout.includes('default: "NCLEX-PN Dashboard"'));
});

test("Phase K.2 (K2-CTA-01): Public RN/PN pathway pages route cleanly into dashboards and guard live BFF catalogues in dev mode", () => {
  const rnPage = read("src/app/(web)/nclex-rn/page-client.tsx");
  assert.ok(rnPage.includes('signInAsDevRole("learner_rn")'));
  assert.equal(rnPage.includes("/dashboards/nclex-rn/auth/login"), false);

  const pnPage = read("src/app/(web)/nclex-pn/page-client.tsx");
  assert.ok(pnPage.includes('signInAsDevRole("learner_pn")'));
  assert.equal(pnPage.includes("/dashboards/nclex-pn/auth/login"), false);

  const catalogue = read("src/components/catalogue/BackendLearningCatalogue.tsx");
  assert.ok(catalogue.includes("getFrontendDataService().isSimulated"));

  const subItem = read("src/app/(web)/pages/subscription/item/SubscriptionItem.tsx");
  assert.ok(subItem.includes("getFrontendDataService().isSimulated"));
});

test("Phase K.2 (K2-STUDY-01): StudyLibraryWorkspace renders structured Markdown instead of raw markdown text", () => {
  const study = read("src/components/study/StudyLibraryWorkspace.tsx");
  assert.ok(study.includes("function StudyMarkdownContent"));
  assert.ok(study.includes("<StudyMarkdownContent markdown={activeResource.contentMarkdown} />"));
  assert.equal(study.includes("whitespace-pre-line"), false);
});

test("Phase K.2 (K2-UX-01): Pathway user alignment, PN 4-step grid, canonical footer links, and register DevAuthQuickPanel", () => {
  const nav = read("src/components/dashboards/learner/PrepFordWorkspaceNav.tsx");
  assert.ok(nav.includes("u.pathway !== expectedPathway"));
  assert.ok(nav.includes("sticky top-0 z-40"));

  const hub = read("src/components/dashboards/learner/FrontendDashboardHub.tsx");
  assert.ok(hub.includes('profile.judgmentSteps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"'));

  const pubFooter = read("src/app/(web)/includes/footer/index.tsx");
  assert.ok(pubFooter.includes('"/pages/subscriptions"'));
  assert.ok(pubFooter.includes('"/nclex-pn#pn-question-experience"'));

  for (const rel of [
    "src/app/dashboards/nclex-rn/includes/footer/Footer.tsx",
    "src/app/dashboards/nclex-pn/includes/footer/Footer.tsx",
  ]) {
    const f = read(rel);
    assert.ok(f.includes("/pages/privacy-policy"));
    assert.ok(f.includes("/pages/terms-of-service"));
    assert.ok(f.includes("/pages/contact-us"));
    assert.ok(f.includes("/pages/faqs"));
  }

  const register = read("src/app/(web)/auth/register/page.tsx");
  assert.ok(register.includes("<DevAuthQuickPanel />"));
});
