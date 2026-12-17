import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

import {
  GET as resultGET,
} from "../src/app/api/nexus/strata/assessment/result/route";
import {
  POST as diyPOST,
} from "../src/app/api/nexus/strata/assessment/exam/diy/route";
import {
  GET as documentGET,
  POST as documentPOST,
} from "../src/app/api/nexus/strata/content/document/route";
import {
  GET as mediaGET,
} from "../src/app/api/media/[...path]/route";
import {
  GET as flashcardsGET,
  POST as flashcardsPOST,
} from "../src/app/api/learner/flashcards/route";

import {
  CLINICAL_PATHWAY_PROFILES,
  computeClientNeedsBreakdown,
  computeReadinessAssessment,
  buildPerformanceTrend,
  buildStudyRecommendations,
} from "../src/lib/learner/clinicalPathway";

import {
  RecallRating,
  computeSm2Schedule,
  classifyFlashcardStatus,
  selectDueFlashcards,
  buildPathwayCuratedDecks,
  SM2_DEFAULT_EASE,
  SM2_MIN_EASE,
  SM2_MAX_EASE,
} from "../src/lib/learner/sm2Scheduler";

import {
  NCLEX_RN_CONFIG,
  NCLEX_PN_CONFIG,
} from "../src/lib/config/nclexProgramIdentity";

function withMockFetch<T>(
  mockFn: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  fn: () => Promise<T>
): Promise<T> {
  const originalFetch = global.fetch;
  global.fetch = mockFn as typeof global.fetch;
  return fn().finally(() => {
    global.fetch = originalFetch;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// A. PATHWAY ISOLATION & ANALYTICS TESTS
// ─────────────────────────────────────────────────────────────────────────────

test("Phase E (ISO-01): Assessment results BFF rejects unauthenticated callers and out-of-scope pathways", async () => {
  // Unauthenticated
  const unauthReq = new NextRequest(
    "http://localhost/api/nexus/strata/assessment/result?fetchtype=relative&pathway=NCLEX_RN"
  );
  const unauthRes = await resultGET(unauthReq);
  assert.equal(unauthRes.status, 401);

  // Out-of-scope pathway (HESI_A2 / ATI_TEAS / GED)
  const outOfScopeReq = new NextRequest(
    "http://localhost/api/nexus/strata/assessment/result?fetchtype=relative&pathway=HESI_A2",
    {
      headers: {
        "x-casto-line": "valid-line",
        "x-casto-badge": "valid-badge",
      },
    }
  );
  const outOfScopeRes = await resultGET(outOfScopeReq);
  assert.equal(outOfScopeRes.status, 403);
});

test("Phase E (ISO-02): Assessment results BFF strictly isolates RN vs PN analytics and enforces learner ownership", async () => {
  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({ id: 42, email: "rn@prepford.test", role: "learner" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            totalResults: 4,
            results: [
              { id: 1, userId: 42, segment: "NCLEX_RN", programGuidId: NCLEX_RN_CONFIG.guidId, title: "RN Exam 1", percentageScore: 82 },
              { id: 2, userId: 42, segment: "NCLEX_PN", programGuidId: NCLEX_PN_CONFIG.guidId, title: "PN Exam 1", percentageScore: 71 },
              { id: 3, userId: 99, segment: "NCLEX_RN", programGuidId: NCLEX_RN_CONFIG.guidId, title: "Other User RN Exam", percentageScore: 95 },
              { id: 4, userId: 42, segment: "ATI_TEAS", title: "Out of Scope TEAS", percentageScore: 60 },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      // RN query returns ONLY user 42's NCLEX_RN record
      const rnReq = new NextRequest(
        "http://localhost/api/nexus/strata/assessment/result?fetchtype=relative&pathway=NCLEX_RN",
        {
          headers: {
            "x-casto-line": "valid-line",
            "x-casto-badge": "valid-badge",
          },
        }
      );
      const rnRes = await resultGET(rnReq);
      assert.equal(rnRes.status, 200);
      const rnBody = await rnRes.json();
      assert.equal(rnBody.data.results.length, 1);
      assert.equal(rnBody.data.totalResults, 1);
      assert.equal(rnBody.data.results[0].segment, "NCLEX_RN");
      assert.equal(rnBody.data.results[0].userId, 42);

      // PN query returns ONLY user 42's NCLEX_PN record
      const pnReq = new NextRequest(
        "http://localhost/api/nexus/strata/assessment/result?fetchtype=relative&pathway=NCLEX_PN",
        {
          headers: {
            "x-casto-line": "valid-line",
            "x-casto-badge": "valid-badge",
          },
        }
      );
      const pnRes = await resultGET(pnReq);
      assert.equal(pnRes.status, 200);
      const pnBody = await pnRes.json();
      assert.equal(pnBody.data.results.length, 1);
      assert.equal(pnBody.data.totalResults, 1);
      assert.equal(pnBody.data.results[0].segment, "NCLEX_PN");
    }
  );
});

test("Phase E (ISO-03): Server-bound learner pathway rejects client-supplied cross-pathway manipulation", async () => {
  await withMockFetch(
    async () =>
      new Response(
        JSON.stringify({ id: 7, email: "pn@prepford.test", role: "learner", pathway: "NCLEX_PN" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      ),
    async () => {
      const req = new NextRequest(
        "http://localhost/api/nexus/strata/assessment/result?fetchtype=relative&pathway=NCLEX_RN",
        {
          headers: {
            "x-casto-line": "pn-line",
            "x-casto-badge": "pn-badge",
          },
        }
      );
      const res = await resultGET(req);
      assert.equal(res.status, 403);
    }
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// B. CLINICALLY DIFFERENTIATED DASHBOARD & ANALYTICS TESTS
// ─────────────────────────────────────────────────────────────────────────────

test("Phase E (DASH-01): RN and PN clinical profiles have distinct NCSBN Client Needs and judgment frameworks", () => {
  const rn = CLINICAL_PATHWAY_PROFILES.NCLEX_RN;
  const pn = CLINICAL_PATHWAY_PROFILES.NCLEX_PN;

  assert.equal(rn.dashboardSlug, "nclex-rn");
  assert.equal(pn.dashboardSlug, "nclex-pn");
  assert.equal(rn.judgmentSteps.length, 6); // 6-step NCJMM
  assert.equal(pn.judgmentSteps.length, 4); // 4-step PN cycle

  const rnCodes = rn.clientNeeds.map((c) => c.code);
  const pnCodes = pn.clientNeeds.map((c) => c.code);
  assert.ok(rnCodes.includes("MOC"), "RN must include Management of Care (MOC)");
  assert.ok(rnCodes.includes("PHA"), "RN must include Pharmacological and Parenteral Therapies (PHA)");
  assert.ok(pnCodes.includes("COC"), "PN must include Coordinated Care (COC)");
  assert.ok(pnCodes.includes("PHT"), "PN must include Pharmacological Therapies (PHT)");
  assert.ok(!rnCodes.includes("COC"), "RN must not reuse PN Coordinated Care code");
  assert.ok(!pnCodes.includes("MOC"), "PN must not reuse RN Management of Care code");
});

test("Phase E (DASH-02): Missing data is strictly distinguished from zero performance in Client Needs and Readiness", () => {
  const emptyNeeds = computeClientNeedsBreakdown("NCLEX_RN", []);
  assert.equal(emptyNeeds.length, 8);
  for (const item of emptyNeeds) {
    assert.equal(item.averageScore, null);
    assert.equal(item.status, "unassessed");
  }

  const emptyReadiness = computeReadinessAssessment("NCLEX_PN", []);
  assert.equal(emptyReadiness.status, "unavailable");
  assert.equal(emptyReadiness.averageScore, null);
  assert.equal(emptyReadiness.passRate, null);

  // Genuine 0% score must be preserved as 0 (not null)
  const zeroResult = [
    {
      id: 1,
      guidId: "r-1",
      subjectName: "Management of Care",
      percentageScore: 0,
      passed: false,
      attemptedAt: "2026-11-25T10:00:00Z",
    },
  ];
  const zeroNeeds = computeClientNeedsBreakdown("NCLEX_RN", zeroResult);
  const moc = zeroNeeds.find((n) => n.code === "MOC")!;
  assert.equal(moc.averageScore, 0);
  assert.equal(moc.status, "needs_focus");

  const zeroReadiness = computeReadinessAssessment("NCLEX_RN", zeroResult);
  assert.equal(zeroReadiness.averageScore, 0);
  assert.equal(zeroReadiness.status, "building");
});

test("Phase E (DASH-03): TrendChart data and weak-area recommendations derive strictly from real results", () => {
  const results = [
    { id: 1, guidId: "a", title: "Exam B", percentageScore: 78, passMark: 75, attemptedAt: "2026-11-28T10:00:00Z" },
    { id: 2, guidId: "b", title: "Exam A", percentageScore: 62, passMark: 75, attemptedAt: "2026-11-20T10:00:00Z" },
  ];
  const trend = buildPerformanceTrend(results);
  assert.equal(trend.length, 2);
  assert.equal(trend[0].examTitle, "Exam A");
  assert.equal(trend[1].examTitle, "Exam B");

  assert.deepEqual(buildStudyRecommendations([]), []);
  const recs = buildStudyRecommendations([
    { name: "Pharmacology", score: 54, attempts: 2 },
    { name: "Fundamentals", score: 86, attempts: 3 },
  ]);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].subjectName, "Pharmacology");
  assert.equal(recs[0].priority, "high");
});

test("Phase E (PARITY-01): RN and PN dashboards and sidebars expose full structural parity", () => {
  const root = process.cwd();
  const rnPage = fs.readFileSync(path.join(root, "src/app/dashboards/nclex-rn/page.tsx"), "utf8");
  const pnPage = fs.readFileSync(path.join(root, "src/app/dashboards/nclex-pn/page.tsx"), "utf8");
  assert.ok(rnPage.includes('pathway="NCLEX_RN"'));
  assert.ok(pnPage.includes('pathway="NCLEX_PN"'));

  const rnSidebar = fs.readFileSync(path.join(root, "src/app/dashboards/nclex-rn/includes/sidebar/left/LeftSidebar.tsx"), "utf8");
  const pnSidebar = fs.readFileSync(path.join(root, "src/app/dashboards/nclex-pn/includes/sidebar/left/LeftSidebar.tsx"), "utf8");
  assert.ok(rnSidebar.includes("/vista/study/hub"));
  assert.ok(rnSidebar.includes("/vista/study/flashcards"));
  assert.ok(pnSidebar.includes("/vista/study/hub"));
  assert.ok(pnSidebar.includes("/vista/study/flashcards"));

  assert.ok(fs.existsSync(path.join(root, "src/app/dashboards/nclex-rn/vista/study/hub/page.tsx")));
  assert.ok(fs.existsSync(path.join(root, "src/app/dashboards/nclex-pn/vista/study/hub/page.tsx")));
  assert.ok(fs.existsSync(path.join(root, "src/app/dashboards/nclex-rn/vista/study/flashcards/page.tsx")));
  assert.ok(fs.existsSync(path.join(root, "src/app/dashboards/nclex-pn/vista/study/flashcards/page.tsx")));
});

// ─────────────────────────────────────────────────────────────────────────────
// C. DIY LAUNCHER SECURITY & VALIDATION TESTS
// ─────────────────────────────────────────────────────────────────────────────

test("Phase E (LAUNCH-01): DIY launcher enforces authentication, pathway validation, parameter bounds, and backend subscription gates", async () => {
  // Unauthenticated
  const unauthRes = await diyPOST(
    new NextRequest("http://localhost/api/nexus/strata/assessment/exam/diy", {
      method: "POST",
      body: JSON.stringify({ segment: "NCLEX_RN" }),
    })
  );
  assert.equal(unauthRes.status, 401);

  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(JSON.stringify({ id: 10, role: "learner" }), { status: 200 });
      }
      // Simulate backend subscription gate (403)
      return new Response(
        JSON.stringify({ success: false, message: "Active subscription required" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      const authHeaders = {
        "Content-Type": "application/json",
        "x-casto-line": "valid-line",
        "x-casto-badge": "valid-badge",
      };

      // Unsupported pathway rejected
      const badTrack = await diyPOST(
        new NextRequest("http://localhost/api/nexus/strata/assessment/exam/diy", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ segment: "ATI_TEAS", mode: "Practice", questionsCount: 25 }),
        })
      );
      assert.equal(badTrack.status, 403);

      // Invalid question count rejected
      const badCount = await diyPOST(
        new NextRequest("http://localhost/api/nexus/strata/assessment/exam/diy", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ segment: "NCLEX_PN", mode: "Practice", questionsCount: 9999 }),
        })
      );
      assert.equal(badCount.status, 400);

      // Valid PN launch preserves backend 403 subscription gate (never bypassed)
      const gatedRes = await diyPOST(
        new NextRequest("http://localhost/api/nexus/strata/assessment/exam/diy", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ segment: "NCLEX_PN", mode: "Practice", questionsCount: 25 }),
        })
      );
      assert.equal(gatedRes.status, 403);
      const gatedBody = await gatedRes.json();
      assert.match(String(gatedBody.error), /subscription/i);
    }
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// D. STUDY HUB, PROTECTED DOCUMENTS & MEDIA PROXY TESTS
// ─────────────────────────────────────────────────────────────────────────────

test("Phase E (STUDY-01): Document BFF enforces admin auth on mutations, pathway isolation on GET, and sanitizes raw backend IP URLs", async () => {
  // Unauthenticated mutation rejected
  const unauthPost = await documentPOST(
    new NextRequest("http://localhost/api/nexus/strata/content/document", {
      method: "POST",
      body: JSON.stringify({ file_name: "hack.pdf" }),
    })
  );
  assert.equal(unauthPost.status, 401);

  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return new Response(JSON.stringify({ id: 5, role: "learner" }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: [
            {
              id: 1,
              segment: "NCLEX_PN",
              file_name: "PN-Cardio.pdf",
              file_path: "http://108.61.9.189:8008/uploads/pn-cardio.pdf",
            },
            {
              id: 2,
              segment: "NCLEX_RN",
              file_name: "RN-ICU.pdf",
              file_path: "http://108.61.9.189:8008/uploads/rn-icu.pdf",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      const pnDocsRes = await documentGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/content/document?fetchtype=relative&pathway=NCLEX_PN",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(pnDocsRes.status, 200);
      const body = await pnDocsRes.json();
      assert.equal(body.data.length, 1);
      assert.equal(body.data[0].file_name, "PN-Cardio.pdf");
      assert.equal(body.data[0].file_path, "/api/media/uploads/pn-cardio.pdf");
      assert.ok(!String(body.data[0].file_path).includes("108.61.9.189"));
    }
  );
});

test("Phase E (STUDY-02): Media proxy rejects path traversal and protocol injection", async () => {
  const traversalRes = await mediaGET(
    new NextRequest("http://localhost/api/media/../etc/passwd"),
    { params: Promise.resolve({ path: ["..", "etc", "passwd"] }) }
  );
  assert.equal(traversalRes.status, 400);

  const protoRes = await mediaGET(
    new NextRequest("http://localhost/api/media/http://evil.test/x"),
    { params: Promise.resolve({ path: ["http://evil.test", "x"] }) }
  );
  assert.equal(protoRes.status, 400);
});

// ─────────────────────────────────────────────────────────────────────────────
// E. SM-2 FLASHCARD ALGORITHM & BFF ISOLATION TESTS
// ─────────────────────────────────────────────────────────────────────────────

test("Phase E (SM2-01): SM-2 scheduler matches established PrepFord SpacedRepetitionService rules", () => {
  const fixedNow = new Date("2026-12-01T00:00:00.000Z");

  // Good: rep 1 -> 1 day, rep 2 -> 6 days, rep 3 -> round(6 * 2.5) = 15 days
  const g1 = computeSm2Schedule(RecallRating.Good, 0, SM2_DEFAULT_EASE, 0, fixedNow);
  assert.equal(g1.repetitionCount, 1);
  assert.equal(g1.intervalDays, 1);
  assert.equal(g1.easeFactor, 2.5);

  const g2 = computeSm2Schedule(RecallRating.Good, g1.intervalDays, g1.easeFactor, g1.repetitionCount, fixedNow);
  assert.equal(g2.repetitionCount, 2);
  assert.equal(g2.intervalDays, 6);

  const g3 = computeSm2Schedule(RecallRating.Good, g2.intervalDays, g2.easeFactor, g2.repetitionCount, fixedNow);
  assert.equal(g3.repetitionCount, 3);
  assert.equal(g3.intervalDays, 15);

  // Again: resets repetition to 0, drops ease by 0.20, interval = 1
  const again = computeSm2Schedule(RecallRating.Again, 15, 2.5, 3, fixedNow);
  assert.equal(again.repetitionCount, 0);
  assert.equal(again.intervalDays, 1);
  assert.equal(again.easeFactor, 2.3);

  // Ease floor clamp at 1.30
  const floorAgain = computeSm2Schedule(RecallRating.Again, 1, 1.35, 0, fixedNow);
  assert.equal(floorAgain.easeFactor, SM2_MIN_EASE);

  // Easy: rep 1 -> round(3 * 1.3) = 4 days, ease +0.15 (capped at 3.00)
  const easy1 = computeSm2Schedule(RecallRating.Easy, 0, 2.95, 0, fixedNow);
  assert.equal(easy1.repetitionCount, 1);
  assert.equal(easy1.intervalDays, 4);
  assert.equal(easy1.easeFactor, SM2_MAX_EASE);

  // Hard: preserves min rep 1, ease -0.15, interval = round(max(interval,1)*1.2)
  const hard = computeSm2Schedule(RecallRating.Hard, 10, 2.5, 2, fixedNow);
  assert.equal(hard.repetitionCount, 2);
  assert.equal(hard.intervalDays, 12);
  assert.equal(hard.easeFactor, 2.35);
});

test("Phase E (SM2-02): Due-card classification and pathway isolation prevent RN/PN deck mixing", () => {
  const now = new Date("2026-12-01T12:00:00.000Z");
  const rnDecks = buildPathwayCuratedDecks("NCLEX_RN");
  const pnDecks = buildPathwayCuratedDecks("NCLEX_PN");

  assert.ok(rnDecks.length > 0);
  assert.equal(rnDecks.length, pnDecks.length);
  assert.ok(rnDecks[0].id.startsWith("nclex-rn:"));
  assert.ok(pnDecks[0].id.startsWith("nclex-pn:"));

  const mixedCards = [rnDecks[0].cards[0], pnDecks[0].cards[0]];
  const dueRn = selectDueFlashcards(mixedCards, "NCLEX_RN", now);
  assert.equal(dueRn.length, 1);
  assert.equal(dueRn[0].pathway, "NCLEX_RN");

  assert.equal(classifyFlashcardStatus({ lastReviewedAt: null, dueAt: null }, now), "new");
  assert.equal(
    classifyFlashcardStatus({ lastReviewedAt: "2026-11-30T00:00:00Z", dueAt: "2026-12-01T00:00:00Z" }, now),
    "due"
  );
  assert.equal(
    classifyFlashcardStatus({ lastReviewedAt: "2026-12-01T00:00:00Z", dueAt: "2026-12-05T00:00:00Z" }, now),
    "reviewed"
  );
});

test("Phase E (SM2-03): Flashcards BFF enforces auth, pathway isolation, answerRevealed, and honest 501 persistence contract", async () => {
  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ id: 22, role: "learner" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const authHeaders = {
        "Content-Type": "application/json",
        "x-casto-line": "valid-line",
        "x-casto-badge": "valid-badge",
      };

      // GET RN decks succeeds with honest persistenceSupported: false
      const getRes = await flashcardsGET(
        new NextRequest("http://localhost/api/learner/flashcards?pathway=NCLEX_RN", {
          headers: authHeaders,
        })
      );
      assert.equal(getRes.status, 200);
      const getBody = await getRes.json();
      assert.equal(getBody.pathway, "NCLEX_RN");
      assert.equal(getBody.persistenceSupported, false);
      assert.ok(getBody.data.decks.length > 0);

      // Cross-pathway card review rejected with 403
      const crossRes = await flashcardsPOST(
        new NextRequest("http://localhost/api/learner/flashcards", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            pathway: "NCLEX_PN",
            cardId: "nclex-rn:cardiovascular-disorders:card-1",
            answerRevealed: true,
            rating: RecallRating.Good,
          }),
        })
      );
      assert.equal(crossRes.status, 403);

      // Rating before answer reveal rejected with 400
      const unrevealedRes = await flashcardsPOST(
        new NextRequest("http://localhost/api/learner/flashcards", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            pathway: "NCLEX_PN",
            cardId: "nclex-pn:cardiovascular-disorders:card-1",
            answerRevealed: false,
            rating: RecallRating.Good,
          }),
        })
      );
      assert.equal(unrevealedRes.status, 400);

      // Valid review returns honest 501 with computed SM-2 schedule and missing contract
      const validRes = await flashcardsPOST(
        new NextRequest("http://localhost/api/learner/flashcards", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            pathway: "NCLEX_PN",
            cardId: "nclex-pn:cardiovascular-disorders:card-1",
            answerRevealed: true,
            rating: RecallRating.Good,
            previousIntervalDays: 0,
            previousEaseFactor: 2.5,
            previousRepetitionCount: 0,
          }),
        })
      );
      assert.equal(validRes.status, 501);
      const validBody = await validRes.json();
      assert.equal(validBody.persistenceSupported, false);
      assert.equal(validBody.computedSchedule.intervalDays, 1);
      assert.equal(validBody.computedSchedule.repetitionCount, 1);
    }
  );
});
