import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import nextConfig from "../next.config";
import { DEV_QUESTIONS } from "../src/lib/frontend-data/devFixtures";
import {
  findFirstInvalidSataResponse,
  validateSataSelectionCount,
} from "../src/lib/utils/exams/examContract";
import { sanitizeExamHtml } from "../src/lib/security/sanitizeExamHtml";

const ROOT = path.resolve(process.cwd());

function listTsxFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return listTsxFiles(fullPath);
    return entry.isFile() && fullPath.endsWith(".tsx") ? [fullPath] : [];
  });
}

test("Phase L.1 (F-01): exact SATA count gates empty, under-, exact-, and over-selection", () => {
  assert.equal(validateSataSelectionCount(0, 3).valid, false);
  assert.equal(validateSataSelectionCount(2, 3).valid, false);
  assert.equal(validateSataSelectionCount(3, 3).valid, true);
  assert.equal(validateSataSelectionCount(4, 3).valid, false);
  assert.equal(validateSataSelectionCount(0, null).valid, true);
});

test("Phase L.1 (F-01): Submit finds the first incomplete exact-count SATA response", () => {
  const questions = [
    { id: "single-choice", format: "single" },
    { id: "rn-sata", format: "sata", requiredSelectionCount: 3 },
    { id: "open-sata", format: "sata", requiredSelectionCount: null },
  ];

  assert.deepEqual(findFirstInvalidSataResponse(questions, {}), {
    questionIndex: 1,
    error: "Please select exactly 3 options (0 selected).",
  });
  assert.deepEqual(
    findFirstInvalidSataResponse(questions, { "rn-sata": ["a", "b"] }),
    {
      questionIndex: 1,
      error: "Please select exactly 3 options (2 selected).",
    }
  );
  assert.equal(
    findFirstInvalidSataResponse(questions, {
      "rn-sata": ["a", "b", "c"],
    }),
    null
  );
  assert.equal(
    findFirstInvalidSataResponse(questions, {
      "rn-sata": ["a", "b", "c"],
      "open-sata": [],
    }),
    null
  );
});

test("Phase L.1 (F-01): RN and PN fixture SATA contracts retain their exact counts", () => {
  const rnQuestion = DEV_QUESTIONS.find((question) => question.id === "q-rn-02");
  const pnQuestion = DEV_QUESTIONS.find((question) => question.id === "q-pn-02");

  assert.equal(rnQuestion?.requiredSelectionCount, 3);
  assert.equal(pnQuestion?.requiredSelectionCount, 2);
  assert.equal(
    findFirstInvalidSataResponse([rnQuestion!], {})?.error,
    "Please select exactly 3 options (0 selected)."
  );
  assert.equal(
    findFirstInvalidSataResponse([pnQuestion!], { "q-pn-02": ["a", "b"] }),
    null
  );
});

test("Phase L.1 (F-01): Next and Submit both use the SATA validation boundary", () => {
  const runner = fs.readFileSync(
    path.join(ROOT, "src/components/assessments/FrontendExamRunner.tsx"),
    "utf8"
  );
  const nextHandler = runner.slice(
    runner.indexOf("const handleNext ="),
    runner.indexOf("const handleToggleFlag =")
  );
  const submitHandler = runner.slice(
    runner.indexOf("const handleSubmit ="),
    runner.indexOf("let correctCount =", runner.indexOf("const handleSubmit ="))
  );

  assert.match(nextHandler, /if \(!validateCurrentSata\(\)\) return;/);
  assert.doesNotMatch(nextHandler, /selectedOptions\.length\s*>\s*0/);
  assert.match(
    submitHandler,
    /findFirstInvalidSataResponse\(sequence,\s*answers\)/
  );
  assert.match(submitHandler, /setCurrentIndex\(invalidSataResponse\.questionIndex\)/);
});

test("Phase L.1 (F-03): security headers cover all routes without a resource-blocking CSP", async () => {
  const rules = await nextConfig.headers?.();
  const globalRule = rules?.find((rule) => rule.source === "/:path*");

  assert.ok(globalRule, "A global matcher must cover public, auth, dashboard, legacy, and API routes");
  const headers = new Map(globalRule.headers.map(({ key, value }) => [key.toLowerCase(), value]));
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.equal(headers.get("content-security-policy"), "frame-ancestors 'none'");
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(headers.get("content-security-policy")?.includes("script-src"), false);
});

test("Phase L.1 (F-04): sanitizer preserves educational markup and removes executable content", () => {
  const safe = sanitizeExamHtml(
    "<p>Assess <strong>airway</strong> status and review <em>trend</em><sup>1</sup>.</p>" +
      "<table><tbody><tr><th scope='row'>Oxygen</th><td>2 L/min</td></tr></tbody></table>"
  );

  assert.match(safe, /<strong>airway<\/strong>/);
  assert.match(safe, /<em>trend<\/em>/);
  assert.match(safe, /<sup>1<\/sup>/);
  assert.match(safe, /<table>/);
  assert.match(safe, /Oxygen/);

  const unsafe = sanitizeExamHtml(
    '<p onclick="alert(1)">text</p><script>alert(1)</script>' +
      '<img src="x" onerror="alert(1)">' +
      '<a href="javascript:alert(1)">unsafe link</a>' +
      '<a href="data:text/html,alert(1)">unsafe data URL</a>' +
      '<iframe src="https://attacker.example"></iframe><object></object><embed>'
  );

  assert.doesNotMatch(unsafe, /<script|onerror|onclick|javascript:|data:text\/html|<iframe|<object|<embed/i);
  assert.match(unsafe, /<p>text<\/p>/);
});

test("Phase L.1 (F-04): malformed and empty exam HTML are handled safely", () => {
  assert.equal(sanitizeExamHtml(""), "");
  assert.equal(sanitizeExamHtml(null), "");
  assert.match(sanitizeExamHtml("<p><strong>Malformed"), /<strong>Malformed<\/strong>/);
});

test("Phase L.1 (F-04): every legacy exam HTML sink uses the shared sanitizer", () => {
  const root = path.join(ROOT, "src/app/web/(livexams)/partials");
  const files = listTsxFiles(root);
  const sinks: Array<{ file: string; expression: string }> = [];

  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    const matches = source.matchAll(/dangerouslySetInnerHTML=\{\{[^}]*\}\}/g);
    for (const match of matches) {
      sinks.push({ file, expression: match[0] });
    }
  }

  assert.ok(sinks.length > 0);
  for (const sink of sinks) {
    assert.match(
      sink.expression,
      /sanitizeExamHtml\(/,
      `${path.relative(ROOT, sink.file)} contains an unsanitized HTML sink`
    );
  }
});

test("Phase L.1 (F-05): only explicitly approved browser-safe environment keys are inlined", () => {
  const expectedPublicKeys = [
    "SKEW_LINE_ACTIVE_BACKEND",
    "SKEW_LINE_APP_CANONICALLINK",
    "SKEW_LINE_APP_DOMAIN",
    "SKEW_LINE_APP_VERSION",
    "SKEW_LINE_DEVELOPER_NAME",
    "SKEW_LINE_GOOGLE_CLIENT_ID",
    "SKEW_LINE_SUPPORT_EMAIL",
  ].sort();

  assert.deepEqual(Object.keys(nextConfig.env ?? {}).sort(), expectedPublicKeys);
});

test("Phase L.1 (F-07/F-08): mobile navigation exposes state and uses the centralized teal token", () => {
  const navbar = fs.readFileSync(
    path.join(ROOT, "src/app/(web)/includes/navbar/index.tsx"),
    "utf8"
  );

  assert.match(navbar, /aria-expanded=\{mobileMenuOpen\}/);
  assert.match(navbar, /aria-controls="mobile-navigation-menu"/);
  assert.match(navbar, /id="mobile-navigation-menu"/);
  assert.match(navbar, /setMobileMenuOpen\(false\)[\s\S]*?focus\(\)/);
  assert.match(navbar, /text-teal/);
  assert.doesNotMatch(navbar, /#0D9488/i);
});
