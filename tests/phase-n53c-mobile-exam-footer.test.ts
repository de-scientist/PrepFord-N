import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PATHWAYS = ["nclex-rn", "nclex-pn"] as const;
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

function readFooter(pathway: (typeof PATHWAYS)[number], layout: (typeof ALL_LAYOUTS)[number]): string {
  const relPath = `src/app/web/(livexams)/${pathway}/vista/exam/(layout)/${layout}/partials/StickyFooter.tsx`;
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("N53C-FOOTER-01: All 16 RN & PN Vista StickyFooter components eliminate conflicting Share visibility classes and enable responsive wrapping", () => {
  for (const pathway of PATHWAYS) {
    for (const layout of ALL_LAYOUTS) {
      const footer = readFooter(pathway, layout);
      const id = `${pathway}/${layout}/StickyFooter.tsx`;

      // Regression guard: hidden + inline-flex (from EXAM_BUTTON_VARIANTS.utility) caused Share to render at 360px
      // inside a non-wrapping min-w-0 container and overlap Next.
      assert.equal(
        footer.includes("hidden sm:inline-flex ${EXAM_BUTTON_VARIANTS.utility}"),
        false,
        `${id} must not combine hidden sm:inline-flex with EXAM_BUTTON_VARIANTS.utility`
      );

      // Outer footer container and left button group must wrap cleanly on narrow mobile viewports (320px/360px)
      assert.ok(
        footer.includes("flex flex-wrap items-center justify-between text-xs sm:text-sm gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2"),
        `${id} must use responsive flex-wrap footer container with compact mobile padding`
      );
      assert.ok(
        footer.includes("flex items-center flex-wrap gap-1 sm:gap-1.5 min-w-0"),
        `${id} left control group must allow wrapping without overflowing into right controls`
      );
      assert.ok(
        footer.includes("flex-shrink-0 ml-auto sm:ml-0"),
        `${id} right action container must stay right-aligned if wrapped on ultra-narrow viewports`
      );
    }
  }
});

test("N53C-FOOTER-02: All 16 RN & PN Vista StickyFooter components preserve navigation, Share, Switch, font controls, and accessibility", () => {
  for (const pathway of PATHWAYS) {
    for (const layout of ALL_LAYOUTS) {
      const footer = readFooter(pathway, layout);
      const id = `${pathway}/${layout}/StickyFooter.tsx`;

      assert.ok(footer.includes("onClick={goPrev}"), `${id} must preserve Previous handler`);
      assert.ok(footer.includes("disabled={isFirst}"), `${id} must preserve Previous disabled state on first question`);
      assert.ok(footer.includes("onClick={goNext}"), `${id} must preserve Next handler`);
      assert.ok(footer.includes("disabled={isLast}"), `${id} must preserve Next disabled state on last question`);
      assert.ok(footer.includes("onClick={() => setShareOpen(true)}"), `${id} must preserve Share modal trigger`);
      assert.ok(footer.includes("onClick={() => setChooseExamOpen(true)}"), `${id} must preserve Choose Different Exam trigger`);
      assert.ok(footer.includes("onClick={handleSubmit}"), `${id} must preserve Submit handler`);
      assert.ok(footer.includes("onClick={handleUnlock}"), `${id} must preserve Subscribe/Log In unlock handler`);
      assert.ok(footer.includes('aria-label="Decrease font size"'), `${id} must preserve A- aria-label`);
      assert.ok(footer.includes('aria-label="Increase font size"'), `${id} must preserve A+ aria-label`);
      assert.ok(footer.includes("env(safe-area-inset-bottom)"), `${id} must preserve mobile safe-area bottom inset`);
    }
  }
});
