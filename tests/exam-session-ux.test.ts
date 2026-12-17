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

  for (const [label, src] of [
    ["NCLEX-RN", rnExam],
    ["NCLEX-PN", pnExam],
  ] as const) {
    assert.ok(src.includes("#0A6265"), `${label} exam should use PrepFord primary teal`);
    assert.ok(src.includes("#193B42"), `${label} exam should use PrepFord deep navy`);
    assert.ok(src.includes('aria-label="Question pagination"'), `${label} exam should have accessible pagination nav`);
    assert.ok(src.includes("aria-current={active ? \"page\" : undefined}"), `${label} exam dot-pager should mark current question`);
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
