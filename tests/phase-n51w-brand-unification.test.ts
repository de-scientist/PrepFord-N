import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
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

const QLEX_FORBIDDEN_HEX =
  /#(BABBFF|4A6CF7|4F46E5|6366F1|C7FFF2|CEE4FF|E2DBFF|FFFCE6|FFECAD|E1F6E7|D6E4FF|F0EBFB)\b/i;

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("N51W-BRAND-01: All 16 RN & PN exam-runner UpperStickyNavBar components use PrepFord logo, alt text, APP_NAME, and pathway pill", () => {
  for (const pathway of PATHWAYS) {
    const otherLabel = pathway.label === "NCLEX-RN" ? "NCLEX-PN" : "NCLEX-RN";
    for (const layout of EXAM_LAYOUTS) {
      const rel = `src/app/web/(livexams)/${pathway.slug}/vista/exam/(layout)/${layout}/partials/UpperStickyNavBar.tsx`;
      const src = readSrc(rel);

      assert.ok(src.includes("/prepford-logo.png"), `${rel} must use /prepford-logo.png`);
      assert.ok(src.includes("{APP_NAME}"), `${rel} must render APP_NAME`);
      assert.ok(
        src.includes('alt="PrepFord NCLEX logo"'),
        `${rel} must use PrepFord-branded light logo alt text`
      );
      assert.ok(
        src.includes('alt="PrepFord NCLEX dark logo"'),
        `${rel} must use PrepFord-branded dark logo alt text`
      );
      assert.ok(src.includes(pathway.label), `${rel} must display ${pathway.label} badge`);
      assert.equal(
        src.includes(otherLabel),
        false,
        `${rel} must not leak ${otherLabel} branding`
      );
    }
  }
});

test("N51W-BRAND-02: RN & PN exam-session root layouts define pathway-specific PrepFord metadata and noindex", () => {
  for (const pathway of PATHWAYS) {
    const rel = `src/app/web/(livexams)/${pathway.slug}/layout.tsx`;
    const src = readSrc(rel);

    assert.ok(src.includes("export const metadata: Metadata"), `${rel} must export metadata`);
    assert.ok(
      src.includes(`${pathway.label} Exam Session`),
      `${rel} must set ${pathway.label} Exam Session title`
    );
    assert.ok(src.includes("index: false"), `${rel} must mark live exam sessions noindex`);
  }
});

test("N51W-BRAND-03: Zero Qlex text or Qlex-derived indigo/pastel hexes remain in active RN/PN exam, progress, and subject interfaces", () => {
  const filesToCheck: string[] = [
    "src/app/dashboards/nclex-rn/vista/assessment/exams/progress/absolute/page.tsx",
    "src/app/dashboards/nclex-pn/vista/assessment/exams/progress/absolute/page.tsx",
    "src/app/dashboards/nclex-rn/vista/assessment/exams/distinct/overview/page.tsx",
    "src/app/dashboards/nclex-pn/vista/assessment/exams/distinct/overview/page.tsx",
    "src/app/dashboards/nclex-rn/vista/learning/subjects/distinct/overview/page.tsx",
    "src/app/dashboards/nclex-pn/vista/learning/subjects/distinct/overview/page.tsx",
    "src/app/dashboards/nclex-rn/vista/learning/subjects/distinct/outline/page.tsx",
    "src/app/dashboards/nclex-pn/vista/learning/subjects/distinct/outline/page.tsx",
    "src/components/study/SubjectsOverviewWorkspace.tsx",
    "src/components/dashboards/learner/PrepFordWorkspaceNav.tsx",
    "src/components/dashboards/learner/PrepFordDashboardSidebar.tsx",
  ];

  for (const pathway of PATHWAYS) {
    for (const layout of ["cascade", "glacial", "zen"] as const) {
      filesToCheck.push(
        `src/app/web/(livexams)/${pathway.slug}/vista/exam/(layout)/${layout}/partials/LeftSideBar.tsx`
      );
    }
  }

  for (const rel of filesToCheck) {
    const src = readSrc(rel);
    assert.doesNotMatch(src, /\bqlex\b/i, `${rel} must not contain customer-facing Qlex text`);
    assert.doesNotMatch(
      src,
      QLEX_FORBIDDEN_HEX,
      `${rel} must not contain Qlex-derived hex colors`
    );
  }
});

test("N51W-BRAND-04: Exam runners preserve Exam/Review/Tutor mode handling and free-access 10-question guardrails", () => {
  for (const pathway of PATHWAYS) {
    const navSrc = readSrc(`src/app/web/(livexams)/${pathway.slug}/includes/navbar/Navbar.tsx`);
    assert.ok(navSrc.includes("normalizeAssessmentMode"), `${pathway.slug} Navbar must normalize assessment modes`);
    assert.ok(navSrc.includes(pathway.label), `${pathway.slug} Navbar must display ${pathway.label}`);

    const genericExamSrc = readSrc(
      `src/app/web/(livexams)/${pathway.slug}/vista/exam/(layout)/generic/page.tsx`
    );
    assert.ok(genericExamSrc.includes("FreeAccessBanner"), `${pathway.slug} exam must preserve FreeAccessBanner`);
    assert.ok(genericExamSrc.includes("FreeAccessExhaustedCard"), `${pathway.slug} exam must preserve FreeAccessExhaustedCard`);
    assert.ok(
      genericExamSrc.includes(`pathwayLabel="${pathway.label}"`),
      `${pathway.slug} exam must pass pathwayLabel="${pathway.label}"`
    );
  }
});
