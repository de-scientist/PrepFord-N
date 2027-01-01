import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Exam Session UX: RN and PN generic exam pages use PrepFord branding, accessible nav, and correct results routes", () => {
  const rnExam = fs.readFileSync(
    path.join(process.cwd(), "src/app/web/(livexams)/nclex-rn/vista/exam/(layout)/generic/page.tsx"),
    "utf8"
  );
  const pnExam = fs.readFileSync(
    path.join(process.cwd(), "src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/page.tsx"),
    "utf8"
  );
  const pagination = fs.readFileSync(
    path.join(process.cwd(), "src/components/exam/ExamQuestionPagination.tsx"),
    "utf8"
  );

  assert.ok(pagination.includes("#245558"), "Shared ExamQuestionPagination should use PrepFord primary teal");
  assert.ok(pagination.includes("#12353B"), "Shared ExamQuestionPagination should use PrepFord deep teal");
  assert.ok(pagination.includes('aria-label="Question pagination"'), "ExamQuestionPagination should have accessible pagination nav");
  assert.ok(pagination.includes('aria-current={active ? "page" : undefined}'), "ExamQuestionPagination should mark current question");

  for (const [label, src] of [
    ["NCLEX-RN", rnExam],
    ["NCLEX-PN", pnExam],
  ] as const) {
    assert.ok(src.includes("<ExamProgressHeader"), `${label} exam should use shared ExamProgressHeader`);
    assert.ok(src.includes("<ExamQuestionPagination"), `${label} exam should use shared ExamQuestionPagination`);
    assert.ok(src.includes("useLiveStrataExamContext"), `${label} exam must preserve server-backed LiveStrataExamContext`);
    assert.ok(src.includes("useLiveExamActionContext"), `${label} exam must preserve server-backed LiveExamActionContext`);
  }

  assert.ok(rnExam.includes("/dashboards/nclex-rn/vista/assessment/exams/results/distinct"));
  assert.ok(pnExam.includes("/dashboards/nclex-pn/vista/assessment/exams/results/distinct"));
  assert.equal(pnExam.includes("nalex-pn"), false, "Fixed nalex-pn typo in PN results redirect");
});

test("Exam Navbar: RN and PN exam headers display PrepFord logo", () => {
  for (const slug of ["nclex-rn", "nclex-pn"]) {
    const nav = fs.readFileSync(
      path.join(process.cwd(), `src/app/web/(livexams)/${slug}/includes/navbar/Navbar.tsx`),
      "utf8"
    );
    assert.ok(nav.includes("/prepford-logo.png"));
  }
});
