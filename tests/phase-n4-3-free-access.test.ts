import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

import {
  FREE_ACCESS_QUESTION_LIMIT,
  capFreeAccessQuestions,
  evaluateFreeAccessExamState,
  extractBackendFreeAllowance,
} from "../src/lib/learner/freeAccessEntitlement";
import { NCLEX_RN_CONFIG, NCLEX_PN_CONFIG } from "../src/lib/config/nclexProgramIdentity";
import { GET as getSubjects } from "../src/app/api/nexus/strata/learning/subject/route";
import { GET as getExams } from "../src/app/api/nexus/strata/assessment/exam/route";
import { GET as getResults } from "../src/app/api/nexus/strata/assessment/result/route";

const ROOT = path.resolve(__dirname, "..");

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("N43-FREE-01: capFreeAccessQuestions enforces 10-question limit for unsubscribed learners", () => {
  assert.equal(FREE_ACCESS_QUESTION_LIMIT, 10);
  const questions = Array.from({ length: 25 }, (_, i) => ({ id: i + 1 }));

  const freeCapped = capFreeAccessQuestions(questions, false, false, null);
  assert.equal(freeCapped.length, 10);

  const partialCapped = capFreeAccessQuestions(questions, false, false, {
    limit: 10,
    used: 7,
    remaining: 3,
    exhausted: false,
    scope: "pathway",
  });
  assert.equal(partialCapped.length, 3);

  const exhausted = capFreeAccessQuestions(questions, false, false, {
    limit: 10,
    used: 10,
    remaining: 0,
    exhausted: true,
    scope: "pathway",
  });
  assert.equal(exhausted.length, 0);

  const paid = capFreeAccessQuestions(questions, true, false, null);
  assert.equal(paid.length, 25);

  const pub = capFreeAccessQuestions(questions, false, true, null);
  assert.equal(pub.length, 25);
});

test("N43-FREE-02: evaluateFreeAccessExamState distinguishes free_access_active, free_access_exhausted, full_access, and empty_exam", () => {
  const zeroProvisioned = evaluateFreeAccessExamState({
    isPublicAccess: false,
    hasFullAccess: false,
    rawQuestionCount: 0,
    restrictedQuestionCount: 0,
    backendAllowance: null,
  });
  assert.equal(zeroProvisioned.status, "empty_exam");
  assert.equal(zeroProvisioned.canAttemptQuestions, false);

  const activeFree = evaluateFreeAccessExamState({
    isPublicAccess: false,
    hasFullAccess: false,
    rawQuestionCount: 50,
    restrictedQuestionCount: 10,
    backendAllowance: null,
  });
  assert.equal(activeFree.status, "free_access_active");
  assert.equal(activeFree.effectiveLimit, 10);
  assert.equal(activeFree.remainingQuestions, 10);
  assert.equal(activeFree.canAttemptQuestions, true);

  const paidEmpty = evaluateFreeAccessExamState({
    isPublicAccess: false,
    hasFullAccess: true,
    rawQuestionCount: 0,
    restrictedQuestionCount: 0,
    backendAllowance: null,
  });
  assert.equal(paidEmpty.status, "empty_exam");

  const paidFull = evaluateFreeAccessExamState({
    isPublicAccess: false,
    hasFullAccess: true,
    rawQuestionCount: 75,
    restrictedQuestionCount: 75,
    backendAllowance: null,
  });
  assert.equal(paidFull.status, "full_access");
  assert.equal(paidFull.isFreeAccessMode, false);
});

test("N43-FREE-03: extractBackendFreeAllowance parses backend fields safely and returns null when absent", () => {
  assert.equal(extractBackendFreeAllowance({ exam: { id: 1 } }), null);

  const parsed = extractBackendFreeAllowance({
    freeAllowance: { limit: 20, used: 4, remaining: 6, scope: "pathway" },
  });
  assert.ok(parsed);
  assert.equal(parsed.limit, 10); // Capped at FREE_ACCESS_QUESTION_LIMIT
  assert.equal(parsed.used, 4);
  assert.equal(parsed.remaining, 6);
  assert.equal(parsed.exhausted, false);
  assert.equal(parsed.scope, "pathway");
});

test("N43-DEF-02: subject/route.ts and exam/route.ts enforce pathway scoping and reconcile totals on absolute fetch", async () => {
  const originalFetch = globalThis.fetch;
  try {
    // 1. Invalid pathway returns 400
    const badReq = new NextRequest(
      "http://localhost:3000/api/nexus/strata/learning/subject?fetchtype=absolute&pathway=ATI_TEAS"
    );
    const badRes = await getSubjects(badReq);
    assert.equal(badRes.status, 400);

    // 2. RN absolute subjects excludes PN subjects and reconciles skewTotal
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              { id: 1, name: "RN Pharmacology", courseGuidId: NCLEX_RN_CONFIG.primaryCourseGuidId },
              { id: 2, name: "NCLEX PN Fundamentals", courseGuidId: NCLEX_PN_CONFIG.primaryCourseGuidId },
              { id: 3, name: "NCLEX PN Mislabeled", courseGuidId: NCLEX_RN_CONFIG.primaryCourseGuidId },
            ],
            skewTotal: 3,
            skewTotalPages: 1,
            skewPerPage: 12,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    const rnSubjReq = new NextRequest(
      "http://localhost:3000/api/nexus/strata/learning/subject?fetchtype=absolute&pathway=NCLEX_RN"
    );
    const rnSubjRes = await getSubjects(rnSubjReq);
    assert.equal(rnSubjRes.status, 200);
    const rnSubjJson = (await rnSubjRes.json()) as { data: { items: Array<{ id: number }>; skewTotal: number } };
    assert.deepEqual(
      rnSubjJson.data.items.map((x) => x.id),
      [1]
    );
    assert.equal(rnSubjJson.data.skewTotal, 1);

    // 3. RN absolute exams excludes PN-labeled exams even if assessmentGuidId matches
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [
              { id: 10, title: "NCLEX RN Respiratory", assessmentGuidId: NCLEX_RN_CONFIG.assessmentGuidId },
              { id: 11, title: "NCLEX PN-Readiness Assessment Test-1", assessmentGuidId: NCLEX_RN_CONFIG.assessmentGuidId },
            ],
            skewTotal: 2,
            skewTotalPages: 1,
            skewPerPage: 12,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    const rnExamReq = new NextRequest(
      "http://localhost:3000/api/nexus/strata/assessment/exam?fetchtype=absolute&pathway=NCLEX_RN"
    );
    const rnExamRes = await getExams(rnExamReq);
    assert.equal(rnExamRes.status, 200);
    const rnExamJson = (await rnExamRes.json()) as { data: { items: Array<{ id: number }>; skewTotal: number } };
    assert.deepEqual(
      rnExamJson.data.items.map((x) => x.id),
      [10]
    );
    assert.equal(rnExamJson.data.skewTotal, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N43-DEF-05: result/route.ts reconciles totalPages to 1 when filtered results are empty", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/castoline/system/user/list/current")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: { id: 99, guidId: "learner-99", email: "rn@example.com", role: "User" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            users: [
              { userId: 101, userGuidId: "other-user", results: [{ id: 1 }] },
            ],
            totalUsers: 200,
            totalPages: 17,
            perPage: 12,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    const req = new NextRequest(
      "http://localhost:3000/api/nexus/strata/assessment/result?fetchtype=absolute&pathway=NCLEX_RN",
      {
        headers: {
          "x-casto-line": "token-line",
          "x-casto-badge": "token-badge",
        },
      }
    );
    const res = await getResults(req);
    assert.equal(res.status, 200);
    const json = (await res.json()) as { data: { totalUsers: number; totalPages: number } };
    assert.equal(json.data.totalUsers, 0);
    assert.equal(json.data.totalPages, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("N43-UI: RN and PN generic exam pages and reports pages integrate Free Access and N42-DEF-05 fixes", () => {
  for (const slug of ["nclex-rn", "nclex-pn"]) {
    const examSrc = readSource(`src/app/web/(livexams)/${slug}/vista/exam/(layout)/generic/page.tsx`);
    assert.ok(examSrc.includes("FreeAccessBanner"), `${slug} generic exam page should render FreeAccessBanner`);
    assert.ok(examSrc.includes("FreeAccessExhaustedCard"), `${slug} generic exam page should render FreeAccessExhaustedCard`);
    assert.ok(
      examSrc.includes("capFreeAccessQuestions") || examSrc.includes("usePathwayFreeAccessExam"),
      `${slug} generic exam page should cap free access questions`
    );

    const reportsSrc = readSource(`src/app/dashboards/${slug}/vista/assessment/exams/reports/absolute/page.tsx`);
    assert.ok(!reportsSrc.includes("<main"), `${slug} reports page should not render nested <main>`);
    assert.ok(!reportsSrc.includes("VISTA_QUOTES"), `${slug} reports page should not render placeholder VISTA_QUOTES`);
    assert.ok(
      reportsSrc.includes("myAttempts.length > 0 && totalPages > 1"),
      `${slug} reports page should gate pagination on myAttempts.length > 0`
    );
  }
});
