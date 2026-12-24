import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  getSupportedModesForAssessment,
  normalizeAssessmentMode,
} from "../src/lib/learner/assessmentModes";
import { selectQuestionOfTheDay } from "../src/lib/learner/questionOfTheDay";
import { GET as examRouteGet } from "../src/app/api/nexus/strata/assessment/exam/route";

const ROOT = process.cwd();

test("N5-API-01: nominal exam fetch allows valid child subject UUID when dynamicLearningStrataName=subject", async () => {
  const originalFetch = globalThis.fetch;
  let forwardedUrl = "";
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    forwardedUrl = String(input);
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          items: [
            {
              id: 101,
              guidId: "5508015b-a377-4188-8f98-f8aecf94576d",
              title: "PN Fundamentals Practice",
              assessmentGuidId: "c517e71d-f2d6-43ad-b495-9449aa2ed163",
              assessmentId: 6,
            },
          ],
          skewTotal: 1,
          skewTotalPages: 1,
          skewPerPage: 96,
        },
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    const req = new NextRequest(
      "https://www.prepford.com/api/nexus/strata/assessment/exam?fetchtype=nominal&identifier=cc392621-7597-4ad0-a468-5040f370449a&dynamicPage=1&dynamicPerPage=96&dynamicSearch=&dynamicSortDirection=asc&dynamicLearningStrataName=subject&pathway=NCLEX_PN"
    );
    const res = await examRouteGet(req);
    assert.equal(res.status, 200);
    assert.ok(forwardedUrl.includes("identifier=cc392621-7597-4ad0-a468-5040f370449a"));
    assert.ok(!forwardedUrl.includes("pathway="));
    const body = await res.json();
    assert.equal(body.data.items.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N5-API-02: nominal exam fetch still rejects unsupported pathway identifiers", async () => {
  const req = new NextRequest(
    "https://www.prepford.com/api/nexus/strata/assessment/exam?fetchtype=nominal&identifier=cc392621-7597-4ad0-a468-5040f370449a&dynamicLearningStrataName=subject&pathway=HESI_A2"
  );
  const res = await examRouteGet(req);
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(String(body.error), /Only NCLEX-RN and NCLEX-PN are supported/i);
});

test("N5-MODES-01: normalizeAssessmentMode and mode compatibility enforce Review and Exam rules", () => {
  assert.equal(normalizeAssessmentMode("Practice"), "Tutor");
  assert.equal(normalizeAssessmentMode("tutor"), "Tutor");
  assert.equal(normalizeAssessmentMode("review"), "Review");
  assert.equal(normalizeAssessmentMode("Exam"), "Exam");
  assert.equal(normalizeAssessmentMode(null), "Exam");

  const ratInitial = getSupportedModesForAssessment({ kind: "rat", hasCompletedAttempt: false });
  assert.equal(ratInitial.find((m) => m.mode === "Exam")?.available, true);
  assert.equal(ratInitial.find((m) => m.mode === "Tutor")?.available, false);
  assert.equal(ratInitial.find((m) => m.mode === "Review")?.available, false);

  const catWithAttempt = getSupportedModesForAssessment({ kind: "cat", hasCompletedAttempt: true });
  assert.equal(catWithAttempt.find((m) => m.mode === "Review")?.available, true);
  assert.equal(catWithAttempt.find((m) => m.mode === "Tutor")?.available, false);

  const standaloneInitial = getSupportedModesForAssessment({
    kind: "standalone",
    hasCompletedAttempt: false,
  });
  assert.equal(standaloneInitial.find((m) => m.mode === "Tutor")?.available, true);
  assert.equal(standaloneInitial.find((m) => m.mode === "Exam")?.available, true);
  assert.equal(standaloneInitial.find((m) => m.mode === "Review")?.available, false);
});

test("N5-FLASH-01: FlashcardsWorkspace supports Next/Previous navigation and live-safe deck mapping", () => {
  const workspaceSrc = fs.readFileSync(
    path.join(ROOT, "src/components/study/FlashcardsWorkspace.tsx"),
    "utf8"
  );
  assert.match(workspaceSrc, /aria-label="Previous flashcard"/);
  assert.match(workspaceSrc, /aria-label="Next flashcard"/);
  assert.match(workspaceSrc, /Card \{safeIndex \+ 1\} of \{totalCards\}/);

  const providerSrc = fs.readFileSync(
    path.join(ROOT, "src/lib/frontend-data/liveBackendProvider.ts"),
    "utf8"
  );
  assert.match(providerSrc, /d\.title \?\? d\.name \?\? "Flashcard Deck"/);
});

test("N5-DIAG-01: QuestionToolbar removes raw console.log and DashboardPreloader renders children immediately", () => {
  const toolbarSrc = fs.readFileSync(
    path.join(ROOT, "src/app/web/(livexams)/partials/components/QuestionToolbar.tsx"),
    "utf8"
  );
  assert.equal(/console\.log\(/.test(toolbarSrc), false);

  const preloaderSrc = fs.readFileSync(
    path.join(ROOT, "src/components/common/dashboards/elements/DashboardPreloader.tsx"),
    "utf8"
  );
  assert.match(preloaderSrc, /return <>\{children\}<\/>/);
});

test("N5-QOTD-01: Question of the Day is deterministic per date and pathway-isolated", () => {
  const rnA = selectQuestionOfTheDay("NCLEX_RN", "2026-12-23");
  const rnB = selectQuestionOfTheDay("NCLEX_RN", "2026-12-23");
  const pnA = selectQuestionOfTheDay("NCLEX_PN", "2026-12-23");
  assert.equal(rnA.id, rnB.id);
  assert.equal(rnA.pathway, "NCLEX_RN");
  assert.equal(pnA.pathway, "NCLEX_PN");
  assert.notEqual(rnA.id, pnA.id);
});

test("N5-ROUTES-01: All new RN and PN learning ecosystem routes exist", () => {
  const slugs = ["nclex-rn", "nclex-pn"] as const;
  const routes = [
    "cheat-sheets",
    "schedule",
    "question-of-the-day",
    "case-studies",
    "question-types",
  ] as const;

  for (const slug of slugs) {
    for (const route of routes) {
      const target = path.join(ROOT, `src/app/dashboards/${slug}/vista/study/${route}/page.tsx`);
      assert.equal(fs.existsSync(target), true, `Missing route: ${target}`);
    }
  }
});
