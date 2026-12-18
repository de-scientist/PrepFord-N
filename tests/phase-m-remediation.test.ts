import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  LiveBackendProvider,
  LiveBackendUnavailableProvider,
  LiveProviderUnavailableError,
} from "../src/lib/frontend-data/service";

const readSrc = (rel: string) =>
  fs.readFileSync(path.join(process.cwd(), rel), "utf8");

test("Phase M (1A): PN and RN absolute exam overview/outline pages route to valid generic exam routes, not 404 /dashboards/exams", () => {
  const files = [
    "src/app/dashboards/nclex-pn/vista/assessment/exams/absolute/overview/page.tsx",
    "src/app/dashboards/nclex-pn/vista/assessment/exams/absolute/outline/page.tsx",
    "src/app/dashboards/nclex-rn/vista/assessment/exams/absolute/overview/page.tsx",
    "src/app/dashboards/nclex-rn/vista/assessment/exams/absolute/outline/page.tsx",
  ];
  for (const file of files) {
    const src = readSrc(file);
    assert.equal(
      src.includes('VISTA_STRATA_PANEL = "exams"'),
      false,
      `${file} must not set VISTA_STRATA_PANEL = "exams"`
    );
    assert.equal(
      src.includes("learning/sections/distinct"),
      false,
      `${file} must not navigate to invalid learning/sections/distinct route`
    );
    assert.ok(
      src.includes("/generic?mode=Practice&identifier="),
      `${file} must route exam cards to /generic?mode=Practice&identifier=...`
    );
  }
});

test("Phase M (1A): LiveExamActionProvider counts only persisted answers and keeps error toast visible", () => {
  const src = readSrc("src/lib/contexts/web/assessment/live/useLiveExamActionContext.tsx");
  assert.ok(src.includes("!a.dirty &&"));
  assert.ok(src.includes("!a.error"));
  assert.ok(src.includes('status === "error" ? 5000'));
});

test("Phase M (1B): Account menu navigates explicitly, Profile handles errors/#settings, and Logout redirects", () => {
  const menu = readSrc("src/components/account/AccountIdentityMenu.tsx");
  assert.ok(menu.includes("useRouter"));
  assert.ok(menu.includes("router.push(item.href)"));

  const profile = readSrc("src/components/account/ProfileSecurityWorkspace.tsx");
  assert.ok(profile.includes("#settings"));
  assert.ok(profile.includes("ErrorState"));
  assert.ok(profile.includes("EmptyState"));
  assert.ok(profile.includes("finally"));

  const nav = readSrc("src/components/dashboards/learner/PrepFordWorkspaceNav.tsx");
  assert.ok(nav.includes('window.location.assign("/auth/login")'));

  const auth = readSrc("src/lib/auth/learnerAuthorization.ts");
  assert.ok(auth.includes("rawPayload"));
  assert.ok(auth.includes("fetchVerify"));
});

test("Phase M (1C): GeminiAiProvider uses supported gemini-3-flash-preview default model", () => {
  const gemini = readSrc("src/lib/ai/geminiProvider.ts");
  assert.ok(gemini.includes('DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview"'));
  assert.equal(gemini.includes('DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"'), false);
});

test("Phase M (3 & 4): LiveBackendProvider extends LiveBackendUnavailableProvider and preserves SIM-01 fail-closed guards", async () => {
  const live = new LiveBackendProvider();
  assert.equal(live instanceof LiveBackendUnavailableProvider, true);
  assert.equal(live.isSimulated, false);
  assert.equal(live.capabilities.simulatedAssessment, false);
  assert.equal(live.capabilities.serverAuthoritativeScoring, true);

  await assert.rejects(
    () => live.listQuestions("NCLEX_RN"),
    (err: unknown) => err instanceof LiveProviderUnavailableError
  );
  await assert.rejects(
    () => live.signInAsDevRole("learner_rn"),
    (err: unknown) => err instanceof LiveProviderUnavailableError
  );
  assert.equal(await live.getActiveUser(), null);
  assert.deepEqual(await live.listAttempts("NCLEX_PN"), []);
});

test("Phase M (4): CAT, RAT, and StandAlone workspaces use backend assessment catalog in live mode", () => {
  for (const file of [
    "src/components/assessments/CatWorkspace.tsx",
    "src/components/assessments/RatWorkspace.tsx",
    "src/components/assessments/StandAloneWorkspace.tsx",
  ]) {
    const src = readSrc(file);
    assert.ok(src.includes("fetchBackendPathwayExams"), `${file} must fetch backend exams`);
    assert.ok(src.includes("BackendAssessmentCatalog"), `${file} must render BackendAssessmentCatalog`);
  }
});

test("Phase M (6): Theme support covers AnalyticsCharts tooltips and learner dashboard modals/cards", () => {
  const charts = readSrc("src/components/analytics/AnalyticsCharts.tsx");
  assert.ok(charts.includes("var(--popover"));
  assert.ok(charts.includes("var(--border"));
  assert.ok(charts.includes("var(--popover-foreground"));

  for (const file of [
    "src/components/dashboards/learner/ClientNeedsBreakdown.tsx",
    "src/components/dashboards/learner/TrendChart.tsx",
    "src/components/dashboards/learner/DocumentViewerModal.tsx",
  ]) {
    const src = readSrc(file);
    assert.ok(src.includes("dark:bg-slate-900"), `${file} must support dark surface`);
  }
});
