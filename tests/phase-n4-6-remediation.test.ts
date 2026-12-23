import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  capFreeAccessQuestions,
  evaluateFreeAccessExamState,
  getFreeAccessStorageKey,
  recordFreeAccessQuestionAttempt,
  readClientFreeAllowance,
  FREE_ACCESS_QUESTION_LIMIT,
} from "../src/lib/learner/freeAccessEntitlement";
import {
  filterSeekItemsForActiveScope,
  buildSeekHref,
} from "../src/components/search/seekBrandConfig";
import {
  normalizeExamModeParam,
  getExamModeCapabilities,
} from "../src/lib/attempts/exam-mode-utils.mjs";

const ROOT = process.cwd();

function readSrc(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function withMockStorage(fn: (store: Map<string, string>) => void) {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  try {
    fn(store);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  }
}

test("N46-FREE-01: 5-question exam remains submittable even when answering Q5 exhausts allowance", () => {
  const questions = Array.from({ length: 5 }, (_, i) => ({ id: i + 1 }));
  const exhaustedAfterQ5 = {
    limit: 10,
    used: 10,
    remaining: 0,
    exhausted: true,
    scope: "client:NCLEX_RN",
  };

  // New unattempted exam with 0 remaining must be blocked
  const newExamState = evaluateFreeAccessExamState({
    isPublicAccess: false,
    hasFullAccess: false,
    subscriptionLoading: false,
    rawQuestionCount: 5,
    restrictedQuestionCount: 0,
    backendAllowance: exhaustedAfterQ5,
    alreadyAnsweredInExamCount: 0,
  });
  assert.equal(newExamState.status, "free_access_exhausted");
  assert.equal(newExamState.canAttemptQuestions, false);

  // Active 5-question exam where learner just answered Q5 (all 5 answered in this exam)
  const capped = capFreeAccessQuestions(questions, false, false, exhaustedAfterQ5, 5);
  assert.equal(capped.length, 5);

  const inProgressState = evaluateFreeAccessExamState({
    isPublicAccess: false,
    hasFullAccess: false,
    subscriptionLoading: false,
    rawQuestionCount: 5,
    restrictedQuestionCount: capped.length,
    backendAllowance: exhaustedAfterQ5,
    alreadyAnsweredInExamCount: 5,
  });
  assert.equal(inProgressState.status, "free_access_active");
  assert.equal(inProgressState.canAttemptQuestions, true);
});

test("N46-FREE-02: Duplicate answer submission is idempotent and RN/PN allowances stay isolated", () => {
  withMockStorage(() => {
    const learner = "learner-n46-guid";
    const s1 = recordFreeAccessQuestionAttempt("NCLEX_RN", learner, "exam-1:101");
    assert.equal(s1.used, 1);
    assert.equal(s1.remaining, 9);

    // Duplicate save for same question must not double-count
    const s1Dup = recordFreeAccessQuestionAttempt("NCLEX_RN", learner, "exam-1:101");
    assert.equal(s1Dup.used, 1);
    assert.equal(s1Dup.remaining, 9);

    // PN allowance for same learner remains untouched at 10
    const pnState = readClientFreeAllowance("NCLEX_PN", learner);
    assert.equal(pnState.used, 0);
    assert.equal(pnState.remaining, FREE_ACCESS_QUESTION_LIMIT);
    assert.notEqual(
      getFreeAccessStorageKey("NCLEX_RN", learner),
      getFreeAccessStorageKey("NCLEX_PN", learner)
    );
  });
});

test("N46-FREE-03: usePathwayFreeAccessExam restores answeredInExamCount from recordedQuestionKeys on reload", () => {
  const hookSrc = readSrc("src/components/assessments/usePathwayFreeAccessExam.ts");
  assert.ok(
    hookSrc.includes("clientAllowance.recordedQuestionKeys"),
    "Reloading mid-exam must preserve answeredInExamCount from recordedQuestionKeys"
  );
  assert.ok(
    hookSrc.includes("alreadyAnsweredInExamCount: answeredInExamCount"),
    "evaluateState must pass alreadyAnsweredInExamCount to evaluateFreeAccessExamState"
  );
});

test("N46-TIMER-01: All 16 UpperStickyNavBar implementations track examMode and timerStorageKey cleanly", () => {
  const tracks = ["nclex-rn", "nclex-pn"];
  const layouts = ["atlas", "cascade", "classic", "generic", "glacial", "orbit", "pulse", "zen"];
  for (const track of tracks) {
    for (const layout of layouts) {
      const nav = readSrc(
        `src/app/web/(livexams)/${track}/vista/exam/(layout)/${layout}/partials/UpperStickyNavBar.tsx`
      );
      assert.ok(
        nav.includes("const timerStorageKey = examSession?.exam?.guidId"),
        `${track}/${layout} must compute timerStorageKey`
      );
      assert.ok(
        nav.includes('if (examMode === "review") return;'),
        `${track}/${layout} must suppress countdown in Review mode`
      );
      assert.ok(
        nav.includes("[totalSeconds, examMode, timerStorageKey, timeUp, timeWarning, setSecondsLeft, examPaused, isCancelled]"),
        `${track}/${layout} must include examMode and timerStorageKey in countdown useEffect deps`
      );
    }
  }
});

test("N46-MODE-01: Three-mode separation and Review rationale visibility", () => {
  assert.equal(normalizeExamModeParam("exam"), "Exam");
  assert.equal(normalizeExamModeParam("review"), "Review");
  assert.equal(normalizeExamModeParam("tutor"), "Tutor");
  assert.equal(normalizeExamModeParam("practice"), "Tutor");

  assert.equal(getExamModeCapabilities("exam").isTimed, true);
  assert.equal(getExamModeCapabilities("review").isTimed, false);
  assert.equal(getExamModeCapabilities("review").showCorrectByDefault, true);
  assert.equal(getExamModeCapabilities("tutor").canShowHint, true);

  const toolbar = readSrc("src/app/web/(livexams)/partials/components/QuestionToolbar.tsx");
  assert.ok(toolbar.includes("q.questionCorrectAnswers?.some((ca) => Boolean(ca.description)"));
});

test("N46-SEEK-01: Global Search enforces RN/PN and supported-track filtering and routes to PrepFord exam", () => {
  const items = [
    { guidId: "rn-1", name: "RN Cardiac", segment: "NCLEX_RN", programName: "NCLEX-RN" },
    { guidId: "pn-1", name: "PN Foundations", segment: "NCLEX_PN", programName: "NCLEX-PN" },
    { guidId: "teas-1", name: "TEAS Reading", segment: "ATI_TEAS", programName: "ati-teas" },
  ];

  const rnFiltered = filterSeekItemsForActiveScope(items, "NCLEX_RN");
  assert.deepEqual(rnFiltered.map((i) => i.guidId), ["rn-1"]);

  const pnFiltered = filterSeekItemsForActiveScope(items, "NCLEX_PN");
  assert.deepEqual(pnFiltered.map((i) => i.guidId), ["pn-1"]);

  const href = buildSeekHref("exam", items[1], "exam");
  assert.equal(href, "/web/nclex-pn/vista/exam/generic?mode=exam&identifier=pn-1");
});

test("N46-DASH-01: Consolidated dashboard shell and removed legacy components", () => {
  assert.equal(
    fs.existsSync(path.join(ROOT, "src/components/dashboards/learner/LearnerDashboardView.tsx")),
    false
  );
  assert.ok(fs.existsSync(path.join(ROOT, "src/components/dashboards/learner/FrontendDashboardHub.tsx")));
  assert.ok(fs.existsSync(path.join(ROOT, "src/components/dashboards/learner/PrepFordWorkspaceNav.tsx")));
  assert.ok(fs.existsSync(path.join(ROOT, "src/components/dashboards/learner/PrepFordDashboardSidebar.tsx")));
  assert.ok(fs.existsSync(path.join(ROOT, "src/components/dashboards/learner/dashboardNavigation.ts")));
});
