import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  normalizeExamModeParam,
  getExamModeCapabilities,
} from "../src/lib/attempts/exam-mode-utils.mjs";
import {
  capFreeAccessQuestions,
  FREE_ACCESS_QUESTION_LIMIT,
} from "../src/lib/learner/freeAccessEntitlement";
import { filterSeekItemsForActiveScope } from "../src/components/search/seekBrandConfig";

const ROOT = process.cwd();

function readSrc(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function walkFiles(dir: string, exts = [".ts", ".tsx", ".mjs", ".js"]): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

test("N452-MODE-01: QuizNurse three-mode normalization and capability isolation", () => {
  assert.equal(normalizeExamModeParam("exam"), "Exam");
  assert.equal(normalizeExamModeParam("Exam"), "Exam");
  assert.equal(normalizeExamModeParam("assessment"), "Exam");
  assert.equal(normalizeExamModeParam("review"), "Review");
  assert.equal(normalizeExamModeParam("Review"), "Review");
  assert.equal(normalizeExamModeParam("tutor"), "Tutor");
  assert.equal(normalizeExamModeParam("practice"), "Tutor");
  assert.equal(normalizeExamModeParam("preview"), "Preview");
  assert.equal(normalizeExamModeParam(""), null);

  const examCaps = getExamModeCapabilities("Exam");
  assert.equal(examCaps.canonicalMode, "Exam");
  assert.equal(examCaps.showFeedback, false);
  assert.equal(examCaps.canShowCorrectAnswer, false);
  assert.equal(examCaps.canShowHint, false);
  assert.equal(examCaps.isTimed, true);
  assert.equal(examCaps.isReadOnly, false);

  const reviewCaps = getExamModeCapabilities("Review");
  assert.equal(reviewCaps.canonicalMode, "Review");
  assert.equal(reviewCaps.showFeedback, true);
  assert.equal(reviewCaps.canShowCorrectAnswer, true);
  assert.equal(reviewCaps.showCorrectByDefault, true);
  assert.equal(reviewCaps.canShowHint, false);
  assert.equal(reviewCaps.isReadOnly, true);
  assert.equal(reviewCaps.isTimed, false);

  const tutorCaps = getExamModeCapabilities("Tutor");
  assert.equal(tutorCaps.canonicalMode, "Tutor");
  assert.equal(tutorCaps.showFeedback, true);
  assert.equal(tutorCaps.canShowCorrectAnswer, true);
  assert.equal(tutorCaps.showCorrectByDefault, false);
  assert.equal(tutorCaps.canShowHint, true);
  assert.equal(tutorCaps.isReadOnly, false);
  assert.equal(tutorCaps.isTimed, false);

  const practiceCaps = getExamModeCapabilities("Practice");
  assert.equal(practiceCaps.canonicalMode, "Tutor");
  assert.equal(practiceCaps.showFeedback, true);
  assert.equal(practiceCaps.canShowCorrectAnswer, true);
  assert.equal(practiceCaps.canShowHint, true);
});

test("N452-MODE-02: QuestionToolbar and standalone question types isolate Exam/Review/Tutor feedback", () => {
  const toolbar = readSrc("src/app/web/(livexams)/partials/components/QuestionToolbar.tsx");
  assert.ok(toolbar.includes('const canShowHint = m === "practice" || m === "test" || m === "tutor";'));
  assert.ok(toolbar.includes('const canShowCorrectAnswer = m === "practice" || m === "review" || m === "tutor";'));
  assert.ok(toolbar.includes('const [showCorrect, setShowCorrect] = useState(m === "review");'));
  assert.ok(
    toolbar.includes("q.questionCorrectAnswers?.some((ca) => Boolean(ca.description)"),
    "Review mode must render rationale even when correctAnswers array is empty"
  );

  const singleChoice = readSrc(
    "src/app/web/(livexams)/partials/questiontypes/standalone/singleChoice.tsx"
  );
  assert.ok(
    singleChoice.includes('const showFeedback = m === "review" || m === "tutor" || m === "practice";'),
    "Standalone question types must enable showFeedback for review, tutor, and practice"
  );
});

test("N452-BRAND-01: Zero user-facing Qlex branding across all src files", () => {
  const files = walkFiles(path.join(ROOT, "src"));
  const leaks: string[] = [];
  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    if (rel === "src/lib/lexmacasto/qlexSessionBridge.ts" || rel === "src/lib/api/api/api.ts") {
      continue;
    }
    const content = fs.readFileSync(file, "utf8");
    if (/qlex/i.test(content)) {
      leaks.push(rel);
    }
  }
  assert.deepEqual(leaks, [], `User-facing Qlex references found in: ${leaks.join(", ")}`);
});

test("N452-CONSOL-01: Obsolete LearnerDashboardView and legacy RN/PN navbars/sidebars are removed", () => {
  assert.equal(
    fs.existsSync(path.join(ROOT, "src/components/dashboards/learner/LearnerDashboardView.tsx")),
    false
  );
  for (const track of ["nclex-rn", "nclex-pn"]) {
    assert.equal(
      fs.existsSync(path.join(ROOT, `src/app/dashboards/${track}/includes/navbar`)),
      false
    );
    assert.equal(
      fs.existsSync(path.join(ROOT, `src/app/dashboards/${track}/includes/sidebar`)),
      false
    );
    const layout = readSrc(`src/app/dashboards/${track}/layout.tsx`);
    assert.ok(layout.includes("PrepFordWorkspaceNav"));
    assert.ok(layout.includes("PrepFordDashboardSidebar"));
  }
});

test("N452-FREE-01: Free Access pagination stays stable mid-exam and 5-Q exams allow Submit", () => {
  const items = Array.from({ length: 15 }, (_, i) => ({ id: i + 1 }));
  // Start with 10 remaining, 0 answered in this exam -> 10 visible
  assert.equal(
    capFreeAccessQuestions(items, false, false, { limit: 10, used: 0, remaining: 10, exhausted: false, scope: "pathway" }, 0).length,
    FREE_ACCESS_QUESTION_LIMIT
  );
  // Answer Q1 & Q2 in this exam -> remaining=8, answeredInExam=2 -> still 10 visible (no 10->9->8 shift)
  assert.equal(
    capFreeAccessQuestions(items, false, false, { limit: 10, used: 2, remaining: 8, exhausted: false, scope: "pathway" }, 2).length,
    FREE_ACCESS_QUESTION_LIMIT
  );

  // All 16 RN/PN exam layout pages allow Submit on non-truncated exams
  const tracks = ["nclex-rn", "nclex-pn"];
  const layouts = ["atlas", "cascade", "classic", "generic", "glacial", "orbit", "pulse", "zen"];
  for (const track of tracks) {
    for (const layout of layouts) {
      const page = readSrc(`src/app/web/(livexams)/${track}/vista/exam/(layout)/${layout}/page.tsx`);
      assert.ok(
        page.includes('(restrictedFlat.length < rawFlat.length || freeAccessState.status === "free_access_exhausted")'),
        `${track}/${layout}/page.tsx must not lock Submit when free_access_active on non-truncated exam`
      );
      const nav = readSrc(`src/app/web/(livexams)/${track}/vista/exam/(layout)/${layout}/partials/UpperStickyNavBar.tsx`);
      assert.ok(
        nav.includes('if (examMode === "review") return;'),
        `${track}/${layout}/UpperStickyNavBar.tsx must disable countdown in Review mode`
      );
      assert.ok(
        nav.includes("exam_timer_remaining_"),
        `${track}/${layout}/UpperStickyNavBar.tsx must persist timer across reload`
      );
    }
  }
});

test("N452-SEEK-01: Global search filters out excluded non-NCLEX tracks and cross-pathway items", () => {
  const sampleItems = [
    { guidId: "1", name: "RN Cardiac Exam", segment: "NCLEX_RN", programName: "NCLEX-RN" },
    { guidId: "2", name: "PN Fundamentals Exam", segment: "NCLEX_PN", programName: "NCLEX-PN" },
    { guidId: "3", name: "ATI TEAS Science", segment: "ATI_TEAS", programName: "ATI TEAS" },
  ];

  const rnFiltered = filterSeekItemsForActiveScope(sampleItems, "NCLEX_RN");
  assert.deepEqual(
    rnFiltered.map((x) => x.guidId),
    ["1"]
  );

  const pnFiltered = filterSeekItemsForActiveScope(sampleItems, "NCLEX_PN");
  assert.deepEqual(
    pnFiltered.map((x) => x.guidId),
    ["2"]
  );
});
