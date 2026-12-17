import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

import { GET as examGET } from "../src/app/api/nexus/strata/assessment/exam/route";
import { POST as upsertsPOST } from "../src/app/api/nexus/strata/assessment/exam/upserts/route";
import { GET as questionGET } from "../src/app/api/nexus/strata/assessment/question/route";
import { GET as sectionGET } from "../src/app/api/nexus/strata/assessment/section/route";
import { GET as resultGET } from "../src/app/api/nexus/strata/assessment/result/route";
import {
  stripAnswerKeysFromExamSession,
  validateUpsertPayloadIntegrity,
} from "../src/lib/security/assessmentIntegrity";
import { NCLEX_RN_CONFIG, NCLEX_PN_CONFIG } from "../src/lib/config/nclexProgramIdentity";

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

function makeLearnerAuthResponse(pathway: "NCLEX_RN" | "NCLEX_PN" = "NCLEX_RN") {
  return new Response(
    JSON.stringify({
      id: 404,
      guidId: "learner-l2-guid",
      email: "learner.l2@prepford.test",
      role: "learner",
      pathway,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}

function makeSampleExamSessionPayload(options?: { submitted?: boolean }) {
  return {
    success: true,
    data: {
      exam: {
        id: 10,
        guidId: "exam-guid-10",
        title: "NCLEX-RN Readiness Exam",
        assessmentId: NCLEX_RN_CONFIG.assessmentId,
        assessmentGuidId: NCLEX_RN_CONFIG.assessmentGuidId,
        status: options?.submitted ? "Submitted" : "InProgress",
      },
      examActions: options?.submitted
        ? [
            {
              id: 1,
              guidId: "act-1",
              userId: 404,
              actionType: "ActionExamSubmit",
              actionValue: "submitted",
              actionContent: "{}",
              isAttempted: true,
              status: "Submitted",
              createdAt: "2026-12-08T00:00:00Z",
            },
          ]
        : [],
      sections: [
        {
          id: 1,
          guidId: "sec-1",
          name: "Section 1",
          questions: [
            {
              id: 101,
              guidId: "q-101",
              questionText: "Select the priority nursing action.",
              type: "SingleChoice",
              questionOptions: [
                {
                  id: 1001,
                  guidId: "opt-1",
                  option: "A",
                  answerContent: "Assess airway patency",
                  explanation: "SECRET_RATIONALE_AIRWAY",
                },
                {
                  id: 1002,
                  guidId: "opt-2",
                  option: "B",
                  answerContent: "Document findings",
                  explanation: "SECRET_RATIONALE_DOC",
                },
              ],
              questionCorrectAnswers: [
                {
                  id: 5001,
                  guidId: "ca-1",
                  questionId: 101,
                  questionOptionId: 1001,
                  isCorrect: true,
                  description: "SECRET_EXPLANATION",
                  hint: "SECRET_HINT",
                },
              ],
              questionMatrices: [
                {
                  id: 701,
                  guidId: "mat-1",
                  rowHeaders: "[]",
                  columnHeaders: "[]",
                  responseType: "singleChoice",
                  isRequired: true,
                  allowPartialCredit: false,
                  randomizeRows: false,
                  randomizeColumns: false,
                  cells: [
                    {
                      id: 801,
                      guidId: "cell-1",
                      rowIndex: 0,
                      columnIndex: 0,
                      cellValue: "Indicated",
                      isCorrect: true,
                      scoreWeight: 1,
                      explanation: "SECRET_CELL_EXPLANATION",
                      isLocked: false,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  };
}

// 1. Unauthenticated access gates
test("Phase L.2 (AUTH-01): question, section, live exam, and result BFF routes reject anonymous callers with 401 before backend", async () => {
  let backendCalled = false;

  await withMockFetch(
    async () => {
      backendCalled = true;
      return new Response("{}", { status: 200 });
    },
    async () => {
      const qRes = await questionGET(
        new NextRequest("http://localhost/api/nexus/strata/assessment/question?fetchtype=absolute")
      );
      assert.equal(qRes.status, 401);

      const sRes = await sectionGET(
        new NextRequest("http://localhost/api/nexus/strata/assessment/section?fetchtype=absolute")
      );
      assert.equal(sRes.status, 401);

      const eRes = await examGET(
        new NextRequest("http://localhost/api/nexus/strata/assessment/exam?fetchtype=live&identifier=x")
      );
      assert.equal(eRes.status, 401);

      const rRes = await resultGET(
        new NextRequest("http://localhost/api/nexus/strata/assessment/result?fetchtype=distinct&pathway=NCLEX_RN")
      );
      assert.equal(rRes.status, 401);

      assert.equal(backendCalled, false);
    }
  );
});

// 2. Answer-key stripping in live exam delivery
test("Phase L.2 (KEY-01): exam?fetchtype=live strips answer keys, rationales, and matrix correctness in assessment mode and unsubmitted review mode", async () => {
  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_RN");
      }
      return new Response(JSON.stringify(makeSampleExamSessionPayload({ submitted: false })), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    },
    async () => {
      // Standard / exam mode
      const examRes = await examGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/exam?fetchtype=live&identifier=exam-guid-10&dynamicExamMode=exam",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(examRes.status, 200);
      const examBody = await examRes.json();
      const q = examBody.data.sections[0].questions[0];
      assert.deepEqual(q.questionCorrectAnswers, []);
      assert.equal("explanation" in q.questionOptions[0], false);
      assert.equal("isCorrect" in q.questionMatrices[0].cells[0], false);
      assert.equal("scoreWeight" in q.questionMatrices[0].cells[0], false);
      assert.equal("explanation" in q.questionMatrices[0].cells[0], false);

      // Tampered review mode before submission must STILL strip keys
      const reviewRes = await examGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/exam?fetchtype=live&identifier=exam-guid-10&dynamicExamMode=review",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(reviewRes.status, 200);
      const reviewBody = await reviewRes.json();
      assert.deepEqual(reviewBody.data.sections[0].questions[0].questionCorrectAnswers, []);
    }
  );
});

test("Phase L.2 (KEY-02): exam?fetchtype=live preserves answer keys only in tutor mode or submitted review mode", () => {
  const unsubmitted = makeSampleExamSessionPayload({ submitted: false }).data;
  const tutorResult = stripAnswerKeysFromExamSession(unsubmitted, { mode: "tutor" }) as {
    sections: Array<{ questions: Array<{ questionCorrectAnswers: unknown[] }> }>;
  };
  assert.equal(tutorResult.sections[0].questions[0].questionCorrectAnswers.length, 1);

  const submitted = makeSampleExamSessionPayload({ submitted: true }).data;
  const reviewResult = stripAnswerKeysFromExamSession(submitted, { mode: "review" }) as {
    sections: Array<{ questions: Array<{ questionCorrectAnswers: unknown[] }> }>;
  };
  assert.equal(reviewResult.sections[0].questions[0].questionCorrectAnswers.length, 1);
});

test("Phase L.2 (KEY-03): question?fetchtype=absolute requires auth and strips answer-key metadata from response", async () => {
  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_RN");
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            items: makeSampleExamSessionPayload({ submitted: false }).data.sections[0].questions,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      const res = await questionGET(
        new NextRequest("http://localhost/api/nexus/strata/assessment/question?fetchtype=absolute", {
          headers: {
            "x-casto-line": "valid-line",
            "x-casto-badge": "valid-badge",
          },
        })
      );
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.deepEqual(body.data.items[0].questionCorrectAnswers, []);
      assert.equal("explanation" in body.data.items[0].questionOptions[0], false);
    }
  );
});

// 3. Client-forged scoring / identity & server-side SATA enforcement
test("Phase L.2 (SCORE-01): exam/upserts rejects client-forged score, correctness, and identity fields before reaching backend", async () => {
  let backendUpsertCalled = false;

  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_RN");
      }
      backendUpsertCalled = true;
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    },
    async () => {
      for (const forgedField of [
        { isCorrect: true },
        { score: 100 },
        { scoreWeight: 5 },
        { totalScore: 99 },
        { percentage: 100 },
        { passed: true },
        { userId: 9999 },
      ]) {
        const res = await upsertsPOST(
          new NextRequest("http://localhost/api/nexus/strata/assessment/exam/upserts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
            body: JSON.stringify({
              actionGroup: "ExamAnswers",
              submissionType: "ActionSingleChoice",
              examId: 10,
              examGuidId: "exam-guid-10",
              questionId: 101,
              questionGuidId: "q-101",
              answer: 1001,
              ...forgedField,
            }),
          })
        );
        assert.equal(res.status, 400);
      }
      assert.equal(backendUpsertCalled, false);
    }
  );
});

test("Phase L.2 (SATA-01): exam/upserts enforces server-side SATA validation for empty, duplicate, non-array, and exact-count mismatches", async () => {
  let backendUpsertCalled = false;

  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_RN");
      }
      backendUpsertCalled = true;
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    },
    async () => {
      const invalidPayloads = [
        { answer: [] },
        { answer: "not-an-array" },
        { answer: [101, 101] },
        { answer: [101, 102], requiredSelectionCount: 3 },
        { answer: [101, 102, 103, 104], requiredSelectionCount: 3 },
      ];

      for (const bad of invalidPayloads) {
        const res = await upsertsPOST(
          new NextRequest("http://localhost/api/nexus/strata/assessment/exam/upserts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
            body: JSON.stringify({
              actionGroup: "ExamAnswers",
              submissionType: "ActionMultipleSelect",
              examId: 10,
              examGuidId: "exam-guid-10",
              questionId: 101,
              questionGuidId: "q-101",
              ...bad,
            }),
          })
        );
        assert.equal(res.status, 400);
      }
      assert.equal(backendUpsertCalled, false);

      // Valid SATA submission succeeds
      const okRes = await upsertsPOST(
        new NextRequest("http://localhost/api/nexus/strata/assessment/exam/upserts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-casto-line": "valid-line",
            "x-casto-badge": "valid-badge",
          },
          body: JSON.stringify({
            actionGroup: "ExamAnswers",
            submissionType: "ActionMultipleSelect",
            examId: 10,
            examGuidId: "exam-guid-10",
            questionId: 101,
            questionGuidId: "q-101",
            answer: [101, 102, 103],
            requiredSelectionCount: 3,
          }),
        })
      );
      assert.equal(okRes.status, 200);
      assert.equal(backendUpsertCalled, true);
    }
  );
});

test("Phase L.2 (VALID-01): validateUpsertPayloadIntegrity rejects mismatched submissionType and missing identifiers", () => {
  assert.equal(
    validateUpsertPayloadIntegrity(
      { actionGroup: "ExamAnswers", submissionType: "ActionExamSubmit", examId: 1 },
      "ExamAnswers"
    ).valid,
    false
  );
  assert.equal(
    validateUpsertPayloadIntegrity(
      { actionGroup: "ExamLifecycle", submissionType: "ActionExamSubmit" },
      "ExamLifecycle"
    ).valid,
    false
  );
  assert.equal(
    validateUpsertPayloadIntegrity(
      { actionGroup: "ExamLifecycle", submissionType: "ActionExamSubmit", examId: 10 },
      "ExamLifecycle"
    ).valid,
    true
  );
});

// 4. RN/PN pathway isolation and BFF isolation from devFixtures
test("Phase L.2 (ISO-01): RN/PN results enforce pathway isolation and BFF assessment routes never import devFixtures", async () => {
  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_PN");
      }
      return new Response(JSON.stringify({ success: true, data: { items: [] } }), { status: 200 });
    },
    async () => {
      // PN learner requesting RN results must be rejected 403
      const crossRes = await resultGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/result?fetchtype=distinct&pathway=NCLEX_RN",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(crossRes.status, 403);

      // PN learner requesting PN results is permitted
      const pnRes = await resultGET(
        new NextRequest(
          `http://localhost/api/nexus/strata/assessment/result?fetchtype=distinct&pathway=${NCLEX_PN_CONFIG.segment}`,
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(pnRes.status, 200);
    }
  );

  const bffDir = path.join(process.cwd(), "src/app/api/nexus/strata/assessment");
  for (const entry of fs.readdirSync(bffDir, { recursive: true }) as string[]) {
    if (!entry.endsWith(".ts")) continue;
    const content = fs.readFileSync(path.join(bffDir, entry), "utf8");
    assert.ok(!content.includes("devFixtures"), `${entry} must never import devFixtures`);
    assert.ok(!content.includes("devFixtureProvider"), `${entry} must never import devFixtureProvider`);
  }
});
