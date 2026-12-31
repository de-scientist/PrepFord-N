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

function listFilesRecursive(dirRel: string): string[] {
  const absDir = path.join(ROOT, dirRel);
  if (!fs.existsSync(absDir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const rel = path.join(dirRel, entry.name).replace(/\\/g, "/");
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(rel));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(rel);
    }
  }
  return results;
}

test("N51X-VISTA-01: Priority-zero PN Vista generic exam runner is PrepFord-branded with NCLEX-PN identity and zero Qlex/Castoline leaks", () => {
  const genericUpper = readSrc(
    "src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/partials/UpperStickyNavBar.tsx"
  );
  const genericLayout = readSrc(
    "src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/layout.tsx"
  );
  const genericPage = readSrc(
    "src/app/web/(livexams)/nclex-pn/vista/exam/(layout)/generic/page.tsx"
  );
  const pnRootLayout = readSrc("src/app/web/(livexams)/nclex-pn/layout.tsx");

  // Header branding & assets
  assert.ok(genericUpper.includes('"/prepford-logo.png"'));
  assert.ok(genericUpper.includes('alt="PrepFord NCLEX logo"'));
  assert.ok(genericUpper.includes('alt="PrepFord NCLEX dark logo"'));
  assert.ok(genericUpper.includes("{APP_NAME}"));
  assert.ok(genericUpper.includes("NCLEX-PN"));
  assert.equal(genericUpper.includes("NCLEX-RN"), false);
  assert.doesNotMatch(genericUpper, /\bqlex\b/i);
  assert.doesNotMatch(genericUpper, /\/logo\/logo(-dark)?\.png/i);

  // Layout & metadata
  assert.ok(genericLayout.includes("StickyNavBar"));
  assert.ok(genericLayout.includes("StickyFooter"));
  assert.ok(pnRootLayout.includes("NCLEX-PN Exam Session"));
  assert.ok(pnRootLayout.includes("APP_TITLE"));

  // Preserved functionality on generic page
  assert.ok(genericPage.includes("FreeAccessBanner"));
  assert.ok(genericPage.includes("FreeAccessExhaustedCard"));
  assert.ok(genericPage.includes('pathwayLabel="NCLEX-PN"'));
  assert.doesNotMatch(genericPage, /\bqlex\b/i);
});

test("N51X-EXAM-02: All 16 RN & PN exam-runner layout partials are free of Qlex text, Castoline text, legacy logos, and Qlex hexes", () => {
  for (const pathway of PATHWAYS) {
    for (const layout of EXAM_LAYOUTS) {
      const partialsDir = `src/app/web/(livexams)/${pathway.slug}/vista/exam/(layout)/${layout}/partials`;
      const files = listFilesRecursive(partialsDir);
      assert.ok(files.length > 0, `${partialsDir} must contain partial components`);

      for (const rel of files) {
        const src = readSrc(rel);
        assert.doesNotMatch(src, /\bqlex\b/i, `${rel} must not contain Qlex text`);
        assert.doesNotMatch(src, /\bcastoline\b/i, `${rel} must not contain Castoline text`);
        assert.doesNotMatch(
          src,
          /\/logo\/logo(-dark)?\.png/i,
          `${rel} must not reference legacy /logo/logo*.png`
        );
        assert.doesNotMatch(
          src,
          QLEX_FORBIDDEN_HEX,
          `${rel} must not contain Qlex-derived hex colors`
        );
      }
    }
  }
});

test("N51X-ACADEMIC-03: All active RN/PN subject, assessment, and study workspace components are free of Qlex and Castoline UI leaks", () => {
  const dirsToScan = [
    "src/app/dashboards/nclex-rn/vista",
    "src/app/dashboards/nclex-pn/vista",
    "src/components/study",
    "src/components/assessments",
    "src/components/dashboards/learner",
  ];

  for (const dir of dirsToScan) {
    const files = listFilesRecursive(dir);
    assert.ok(files.length > 0, `${dir} must contain files`);
    for (const rel of files) {
      const src = readSrc(rel);
      assert.doesNotMatch(src, /\bqlex\b/i, `${rel} must not contain Qlex text`);
      assert.doesNotMatch(
        src,
        QLEX_FORBIDDEN_HEX,
        `${rel} must not contain Qlex-derived hex colors`
      );
      // Exclude code comments when checking for Castoline in customer-facing JSX/copy
      const nonCommentLines = src
        .split(/\r?\n/)
        .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
        .join("\n");
      assert.doesNotMatch(
        nonCommentLines,
        /\bcastoline\b/i,
        `${rel} must not expose Castoline in customer-facing code`
      );
    }
  }
});
