import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fetchBackendPathwayExams } from "@/lib/learner/backendAssessments";
import { LiveBackendProvider } from "@/lib/frontend-data/liveBackendProvider";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("Phase N.4 (Phase 1): ScrollToTopButton is removed from all shells and layouts", () => {
  const layoutPaths = [
    "src/app/(web)/WebChromeShell.tsx",
    "src/app/dashboards/nclex-rn/layout.tsx",
    "src/app/dashboards/nclex-pn/layout.tsx",
    "src/app/dashboards/ati-teas/layout.tsx",
    "src/app/dashboards/hesi-a2/layout.tsx",
    "src/app/dashboards/lpn-nursing/layout.tsx",
    "src/app/dashboards/rn-nursing/layout.tsx",
    "src/app/web/(nexus)/layout.tsx",
  ];

  for (const rel of layoutPaths) {
    const src = readSrc(rel);
    assert.equal(
      src.includes("ScrollToTopButton"),
      false,
      `${rel} must not import or render ScrollToTopButton`
    );
  }
});

test("Phase N.4 (Phase 2): Learner dashboard and analytics use PrepFord palette and integrate subjects, exams, and AI Tutor", () => {
  const hub = readSrc("src/components/dashboards/learner/FrontendDashboardHub.tsx");
  const charts = readSrc("src/components/analytics/AnalyticsCharts.tsx");

  for (const hex of ["#0A6265", "#193B42", "#F1F6F4", "#F5EDE2", "#D6E9E3", "#C58B43"]) {
    assert.ok(hub.includes(hex), `FrontendDashboardHub must use PrepFord palette ${hex}`);
  }
  assert.ok(charts.includes("#0A6265"), "AnalyticsCharts must use #0A6265");
  assert.ok(charts.includes("#193B42"), "AnalyticsCharts must use #193B42");
  assert.ok(charts.includes("#C58B43"), "AnalyticsCharts must use #C58B43");

  assert.ok(hub.includes("svc.listSubjects(pathway)"), "Dashboard hub must load backend subjects");
  assert.ok(hub.includes("fetchBackendPathwayExams(pathway)"), "Dashboard hub must load backend exams");
  assert.ok(hub.includes("ai?.openAi()"), "Dashboard hub must expose an AI Tutor entry point");
});

test("Phase N.4 (Phase 3): Exam sessions use PrepFord palette, fix PN StickyFooter route, and fix CAT/RAT workspace guards", () => {
  const runner = readSrc("src/components/assessments/FrontendExamRunner.tsx");
  const cat = readSrc("src/components/assessments/CatWorkspace.tsx");
  const rat = readSrc("src/components/assessments/RatWorkspace.tsx");
  const rnFooter = readSrc("src/app/web/(livexams)/nclex-rn/vista/exam/(layout)/generic/partials/StickyFooter.tsx");
  const pnFooter = readSrc("src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/partials/StickyFooter.tsx");
  const rnExam = readSrc("src/app/web/(livexams)/nclex-rn/vista/exam/(layout)/generic/page.tsx");
  const pnExam = readSrc("src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/page.tsx");

  assert.ok(runner.includes("#0A6265") && runner.includes("#193B42"), "FrontendExamRunner must use PrepFord palette");
  assert.ok(pnFooter.includes('VISTA_STRATA_PANEL = "nclex-pn"'), "PN StickyFooter must route to nclex-pn");
  assert.equal(pnFooter.includes("nalex-pn"), false, "PN StickyFooter must not contain nalex-pn typo");
  assert.ok(rnFooter.includes("#0A6265") && pnFooter.includes("#0A6265"), "Exam StickyFooter modals must use PrepFord palette");
  assert.ok(rnExam.includes("#0A6265") && pnExam.includes("#0A6265"), "Live exam modals must use PrepFord palette");

  // Ensure loading/providerError do not swallow BackendAssessmentCatalog
  assert.equal(
    /if \(loading\)\s*\{\s*if \(backendExams !== null\)/.test(cat),
    false,
    "CatWorkspace must not nest backendExams !== null inside if (loading)"
  );
  assert.equal(
    /if \(loading\)\s*\{\s*if \(backendExams !== null\)/.test(rat),
    false,
    "RatWorkspace must not nest backendExams !== null inside if (loading)"
  );
});

test("Phase N.4 (Phase 4): Light mode tokens and contexts support PrepFord light & dark themes", () => {
  const css = readSrc("src/app/globals.css");
  const panelTheme = readSrc("src/lib/contexts/panel/layout/theme/PanelThemeContext.tsx");
  const examTheme = readSrc("src/lib/contexts/web/assessment/theme/ExamThemeContext.tsx");

  for (const token of [
    "--pf-deep-teal",
    "--pf-dark-blue-green",
    "--pf-light-bg",
    "--pf-warm-neutral",
    "--pf-soft-teal",
    "--pf-gold",
  ]) {
    assert.ok(css.includes(token), `globals.css must define ${token}`);
  }

  assert.ok(panelTheme.includes("#F1F6F4") && panelTheme.includes("#193B42"), "PanelThemeContext must use PrepFord light tokens");
  assert.ok(examTheme.includes("#F1F6F4") && examTheme.includes("#193B42"), "ExamThemeContext must use PrepFord light tokens");
});

test("Phase N.4 (Phase 5): Backend subject and exam loaders enforce pathway-distinct fetch and pagination", async () => {
  const examCalls: string[] = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    examCalls.push(url);
    if (url.includes("/api/nexus/strata/assessment/exam")) {
      const pageMatch = url.match(/(?:dynamicPage|page)=(\d+)/);
      const page = pageMatch ? Number(pageMatch[1]) : 1;
      const items =
        page === 1
          ? [{ id: 1, guidId: "pn-exam-1", title: "PN Readiness 1", accessType: "Free", duration: 60, questionsCount: 75 }]
          : [{ id: 2, guidId: "pn-exam-2", title: "PN Readiness 2", accessType: "Paid", duration: 90, questionsCount: 85 }];
      return new Response(JSON.stringify({ data: { items, totalPages: 2 } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/api/nexus/strata/learning/subject")) {
      return new Response(
        JSON.stringify({
          data: {
            items: [{ id: 10, guidId: "pn-subj-1", name: "PN Safe Care", questionsCount: 40 }],
            totalPages: 1,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    const exams = await fetchBackendPathwayExams("NCLEX_PN");
    assert.equal(exams.length, 2, "Must paginate through all backend exam pages");
    assert.ok(
      examCalls.every((u) => u.includes("fetchtype=distinct") && u.includes("identifier=NCLEX_PN")),
      "fetchBackendPathwayExams must use pathway-distinct endpoint"
    );

    const provider = new LiveBackendProvider();
    const subjects = await provider.listSubjects("NCLEX_PN");
    assert.equal(subjects.length, 1);
    assert.equal(subjects[0]?.title, "PN Safe Care");
    assert.ok(
      examCalls.some((u) => u.includes("/api/nexus/strata/learning/subject?fetchtype=distinct&identifier=NCLEX_PN")),
      "LiveBackendProvider.listSubjects must use pathway-distinct endpoint"
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Phase N.4 (Phase 5): Backend errors fail closed without simulated fallback", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: "Service unavailable" }), { status: 503 })) as typeof fetch;

  try {
    await assert.rejects(
      () => fetchBackendPathwayExams("NCLEX_RN"),
      /Live assessment service returned HTTP 503/
    );
    await assert.rejects(
      () => new LiveBackendProvider().listSubjects("NCLEX_RN"),
      /Subjects service returned HTTP 503/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
