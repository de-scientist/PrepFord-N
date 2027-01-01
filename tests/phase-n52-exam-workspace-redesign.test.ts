import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PATHWAYS = [
  { slug: "nclex-rn", label: "NCLEX-RN" },
  { slug: "nclex-pn", label: "NCLEX-PN" },
] as const;

const ALL_LAYOUTS = [
  "atlas",
  "cascade",
  "classic",
  "generic",
  "glacial",
  "orbit",
  "pulse",
  "zen",
] as const;

const PAGED_LAYOUTS = ["atlas", "classic", "generic", "orbit", "pulse"] as const;

function readRel(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("N52-TOKENS-01: Shared PrepFord exam design tokens and components exist with official palette and button hierarchy", () => {
  const tokens = readRel("src/components/exam/examThemeTokens.ts");
  for (const hex of ["#245558", "#478684", "#12353B", "#C79C5E", "#F4DCAE", "#FBF9F4"]) {
    assert.ok(tokens.includes(hex), `examThemeTokens must define ${hex}`);
  }
  for (const variant of ["primary", "secondary", "utility", "destructive", "warning"]) {
    assert.ok(tokens.includes(`${variant}:`), `examThemeTokens must define ${variant} button variant`);
  }

  const timer = readRel("src/components/exam/ExamTimer.tsx");
  assert.ok(timer.includes("tabular-nums"), "ExamTimer must use tabular-nums");
  assert.ok(timer.includes('role="timer"'), "ExamTimer must expose role=timer");
  assert.ok(timer.includes("getTimerStatus"), "ExamTimer must derive normal/warning/critical states");

  const themeCtx = readRel("src/lib/contexts/web/assessment/theme/ExamThemeContext.tsx");
  assert.ok(themeCtx.includes("#FBF9F4"), "ExamThemeContext default surface must use #FBF9F4");
  assert.ok(themeCtx.includes("#12353B"), "ExamThemeContext default text must use #12353B");
});

test("N52-VISTA-02: All 16 RN & PN Vista exam headers, toolbars, footers, and workspaces use unified PrepFord architecture", () => {
  for (const pathway of PATHWAYS) {
    for (const layout of ALL_LAYOUTS) {
      const base = `src/app/web/(livexams)/${pathway.slug}/vista/exam/(layout)/${layout}`;

      const upper = readRel(`${base}/partials/UpperStickyNavBar.tsx`);
      assert.ok(upper.includes("<ExamTimer"), `${base}/partials/UpperStickyNavBar.tsx must render ExamTimer`);
      assert.ok(upper.includes("<ExamModeBadge"), `${base}/partials/UpperStickyNavBar.tsx must render ExamModeBadge`);
      assert.ok(upper.includes("EXAM_BUTTON_VARIANTS"), `${base}/partials/UpperStickyNavBar.tsx must use EXAM_BUTTON_VARIANTS`);
      assert.equal(upper.includes("formatCountdown(secondsLeft)"), false, `${base}/partials/UpperStickyNavBar.tsx must not use legacy hardcoded countdown span`);
      assert.ok(upper.includes("shrink-0 lg:flex-1 lg:min-w-0"), `${base}/partials/UpperStickyNavBar.tsx must prevent right-column leftward overflow at 360px and 768px`);
      assert.ok(upper.includes("gap-1.5 sm:gap-3 opacity-80"), `${base}/partials/UpperStickyNavBar.tsx must use compact mobile spacing on remaining/timer row`);

      const nonSticky = readRel(`${base}/partials/NonStickyNavBar.tsx`);
      assert.ok(nonSticky.includes("EXAM_BUTTON_VARIANTS"), `${base}/partials/NonStickyNavBar.tsx must use EXAM_BUTTON_VARIANTS`);
      assert.equal(nonSticky.includes("bg-yellow-300"), false, `${base}/partials/NonStickyNavBar.tsx must not use bg-yellow-300`);
      assert.equal(nonSticky.includes("bg-yellow-900"), false, `${base}/partials/NonStickyNavBar.tsx must not use brown bg-yellow-900`);
      assert.equal(nonSticky.includes("bg-pink-700"), false, `${base}/partials/NonStickyNavBar.tsx must not use magenta bg-pink-700`);

      const footer = readRel(`${base}/partials/StickyFooter.tsx`);
      assert.ok(footer.includes("EXAM_BUTTON_VARIANTS"), `${base}/partials/StickyFooter.tsx must use EXAM_BUTTON_VARIANTS`);
      assert.ok(footer.includes("env(safe-area-inset-bottom)"), `${base}/partials/StickyFooter.tsx must respect mobile safe-area inset`);
      assert.equal(footer.includes("border-green-600"), false, `${base}/partials/StickyFooter.tsx must not use border-green-600`);

      const page = readRel(`${base}/page.tsx`);
      assert.ok(page.includes("<ExamProgressHeader"), `${base}/page.tsx must render ExamProgressHeader`);
      assert.equal(
        page.includes("from-red-500 via-yellow-400 to-green-500"),
        false,
        `${base}/page.tsx must not use rainbow progress bar`
      );
      assert.ok(page.includes("FreeAccessBanner"), `${base}/page.tsx must preserve FreeAccessBanner`);
      assert.ok(page.includes("useLiveStrataExamContext"), `${base}/page.tsx must preserve LiveStrataExamContext`);
      assert.ok(page.includes("useLiveExamActionContext"), `${base}/page.tsx must preserve LiveExamActionContext`);

      if ((PAGED_LAYOUTS as readonly string[]).includes(layout)) {
        assert.ok(page.includes("<ExamQuestionPagination"), `${base}/page.tsx must render ExamQuestionPagination`);
      }
    }
  }
});

test("N52-RUNNERS-03: CAT, RAT, StandAlone (FrontendExamRunner) and shared QuestionToolbar/Banner use unified PrepFord system", () => {
  const runner = readRel("src/components/assessments/FrontendExamRunner.tsx");
  assert.ok(runner.includes("<ExamTimer"), "FrontendExamRunner must use ExamTimer");
  assert.ok(runner.includes("<ExamPathwayBadge"), "FrontendExamRunner must use ExamPathwayBadge");
  assert.ok(runner.includes("<ExamModeBadge"), "FrontendExamRunner must use ExamModeBadge");
  assert.ok(runner.includes("EXAM_BUTTON_VARIANTS"), "FrontendExamRunner must use EXAM_BUTTON_VARIANTS");

  for (const ws of ["CatWorkspace.tsx", "RatWorkspace.tsx", "StandAloneWorkspace.tsx"]) {
    const src = readRel(`src/components/assessments/${ws}`);
    assert.ok(src.includes("FrontendExamRunner"), `${ws} must delegate to FrontendExamRunner`);
  }

  const banner = readRel("src/components/assessments/FreeAccessStatusBanner.tsx");
  assert.ok(banner.includes("#245558"), "FreeAccessStatusBanner must use PrepFord primary #245558");
  assert.ok(banner.includes("#FBF9F4"), "FreeAccessStatusBanner must use PrepFord warm bg #FBF9F4");

  const toolbar = readRel("src/app/web/(livexams)/partials/components/QuestionToolbar.tsx");
  assert.ok(toolbar.includes('aria-label="Clear selected answer"'), "QuestionToolbar must have accessible Clear label");
  assert.ok(toolbar.includes("aria-pressed={starred}"), "QuestionToolbar must expose aria-pressed on Star");
  assert.ok(toolbar.includes("aria-pressed={bookmarked}"), "QuestionToolbar must expose aria-pressed on Bookmark");
  assert.equal(toolbar.includes("via-purple-100"), false, "QuestionToolbar Flag modal must not use off-brand purple gradient");
});
