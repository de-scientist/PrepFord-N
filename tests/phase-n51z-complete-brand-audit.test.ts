import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const EXCLUDED_TRACKS = [
  "ati-teas",
  "hesi-a2",
  "lpn-nursing",
  "rn-nursing",
  "rn-nusring",
  "pre-nursing",
  "cna",
  "ged",
  "certification",
  "certifications",
  "praxis",
  "admin",
];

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

const QLEX_FORBIDDEN_HEX =
  /#(BABBFF|4A6CF7|4F46E5|6366F1|C7FFF2|CEE4FF|E2DBFF|FFFCE6|FFECAD|E1F6E7|D6E4FF|F0EBFB)\b/i;

const INDIGO_CLASS_RE =
  /\b(?:bg|text|border|ring|from|to|via|divide|hover:bg|hover:text|focus:ring|focus:border)-indigo-\d{2,3}\b/;

function isExcluded(relPath: string): boolean {
  return EXCLUDED_TRACKS.some(
    (t) => relPath.includes(`/${t}/`) || relPath.endsWith(`/${t}`)
  );
}

function walkFiles(dirRel: string): string[] {
  const absDir = path.join(ROOT, dirRel);
  if (!fs.existsSync(absDir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const rel = path.join(dirRel, entry.name).replace(/\\/g, "/");
    if (entry.isDirectory()) {
      results.push(...walkFiles(rel));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(rel);
    }
  }
  return results;
}

test("N51Z-INVENTORY-01: Every active learner-facing page.tsx (all 196 routes) is free of legacy branding, Qlex hexes, and indigo classes", () => {
  const allPages = walkFiles("src/app").filter(
    (f) => f.endsWith("/page.tsx") && !isExcluded(f)
  );
  assert.ok(
    allPages.length >= 196,
    `Expected at least 196 active routes, found ${allPages.length}`
  );

  for (const rel of allPages) {
    const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const nonComment = src
      .split(/\r?\n/)
      .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
      .join("\n");

    assert.doesNotMatch(nonComment, /\bqlex\b/i, `${rel} must not leak Qlex`);
    assert.doesNotMatch(nonComment, /\bcastoline\b/i, `${rel} must not leak Castoline`);
    assert.doesNotMatch(nonComment, /\bpreform\b/i, `${rel} must not leak PREform`);
    assert.doesNotMatch(
      nonComment,
      /\/logo\/logo(-dark)?\.png/i,
      `${rel} must not reference legacy /logo/logo*.png`
    );
    assert.doesNotMatch(
      nonComment,
      QLEX_FORBIDDEN_HEX,
      `${rel} must not contain Qlex hex colors`
    );
    assert.doesNotMatch(
      nonComment,
      INDIGO_CLASS_RE,
      `${rel} must not contain off-brand indigo-* classes`
    );
    assert.doesNotMatch(
      nonComment,
      /\s*⚓(?=["'`<])/,
      `${rel} must not contain legacy anchor emoji in UI copy`
    );
  }
});

test("N51Z-VISTA-02: All 16 RN & PN Vista exam runners and shared exam partials use PrepFord branding and zero indigo/legacy leaks", () => {
  const sharedPartials = walkFiles("src/app/web/(livexams)/partials");
  assert.ok(sharedPartials.length >= 25, "Expected shared exam partials");

  for (const rel of sharedPartials) {
    const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.doesNotMatch(src, /\bqlex\b/i, `${rel} must not contain Qlex`);
    assert.doesNotMatch(src, INDIGO_CLASS_RE, `${rel} must not contain indigo-* classes`);
    assert.doesNotMatch(src, /\s*⚓(?=["'`<])/, `${rel} must not contain anchor emoji in UI`);
  }

  for (const pathway of [
    { slug: "nclex-rn", label: "NCLEX-RN", opposite: "NCLEX-PN" },
    { slug: "nclex-pn", label: "NCLEX-PN", opposite: "NCLEX-RN" },
  ] as const) {
    for (const layout of EXAM_LAYOUTS) {
      const upperRel = `src/app/web/(livexams)/${pathway.slug}/vista/exam/(layout)/${layout}/partials/UpperStickyNavBar.tsx`;
      const upperSrc = fs.readFileSync(path.join(ROOT, upperRel), "utf8");
      assert.ok(upperSrc.includes("{APP_NAME}"), `${upperRel} must render APP_NAME`);
      assert.ok(upperSrc.includes("/prepford-logo.png"), `${upperRel} must render /prepford-logo.png`);
      assert.ok(upperSrc.includes(pathway.label), `${upperRel} must display ${pathway.label}`);
      assert.equal(
        upperSrc.includes(pathway.opposite),
        false,
        `${upperRel} must not leak ${pathway.opposite}`
      );
      assert.doesNotMatch(upperSrc, INDIGO_CLASS_RE, `${upperRel} must not contain indigo-*`);
    }
  }
});

test("N51Z-COPY-03: RatWorkspace and Flashcards API use PrepFord identity without PREform or Castoline leaks", () => {
  const ratSrc = fs.readFileSync(
    path.join(ROOT, "src/components/assessments/RatWorkspace.tsx"),
    "utf8"
  );
  assert.doesNotMatch(ratSrc, /\bpreform\b/i);
  assert.ok(ratSrc.includes("PrepFord's"));

  const flashcardsApiSrc = fs.readFileSync(
    path.join(ROOT, "src/app/api/learner/flashcards/route.ts"),
    "utf8"
  );
  const flashcardsNoComments = flashcardsApiSrc.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(flashcardsNoComments, /hosted Castoline/i);
  assert.ok(flashcardsApiSrc.includes("PrepFord backend API"));
});
