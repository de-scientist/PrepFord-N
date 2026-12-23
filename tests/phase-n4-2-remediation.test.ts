import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("N42-DEF-01: RN and PN distinct overview pages fall back to authoritative NCLEX pathway identifiers", () => {
  const rnSubj = read("src/app/dashboards/nclex-rn/vista/learning/subjects/distinct/overview/page.tsx");
  assert.ok(rnSubj.includes("NCLEX_RN_CONFIG.primaryCourseGuidId"));

  const pnSubj = read("src/app/dashboards/nclex-pn/vista/learning/subjects/distinct/overview/page.tsx");
  assert.ok(pnSubj.includes("NCLEX_PN_CONFIG.primaryCourseGuidId"));

  const rnExam = read("src/app/dashboards/nclex-rn/vista/assessment/exams/distinct/overview/page.tsx");
  assert.ok(rnExam.includes("NCLEX_RN_CONFIG.assessmentGuidId"));

  const pnExam = read("src/app/dashboards/nclex-pn/vista/assessment/exams/distinct/overview/page.tsx");
  assert.ok(pnExam.includes("NCLEX_PN_CONFIG.assessmentGuidId"));
});

test("N42-DEF-02: exam/route.ts and backendAssessments.ts exclude opposite-pathway NCLEX items", () => {
  const examRoute = read("src/app/api/nexus/strata/assessment/exam/route.ts");
  assert.ok(examRoute.includes("NCLEX[\\s_-]*PN"));
  assert.ok(examRoute.includes("NCLEX[\\s_-]*RN"));

  const backendAssessments = read("src/lib/learner/backendAssessments.ts");
  assert.ok(backendAssessments.includes("NCLEX[\\s_-]*PN"));
  assert.ok(backendAssessments.includes("NCLEX[\\s_-]*RN"));
});

test("N42-DEF-04: useExamAccessGuard restricts cross-plan links to NCLEX_RN/NCLEX_PN and scopes subscriptions by user", () => {
  const guardSrc = read("src/components/common/dashboards/modals/useExamAccessGuard.tsx");
  assert.ok(guardSrc.includes('program.segment !== "NCLEX_RN" && program.segment !== "NCLEX_PN"'));
  assert.ok(guardSrc.includes("isActiveUserSub"));
});
