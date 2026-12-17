import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

import { GET as examGET } from "../src/app/api/nexus/strata/assessment/exam/route";
import { POST as upsertsPOST } from "../src/app/api/nexus/strata/assessment/exam/upserts/route";
import { GET as questionGET } from "../src/app/api/nexus/strata/assessment/question/route";
import { GET as sectionGET } from "../src/app/api/nexus/strata/assessment/section/route";
import { GET as resultGET } from "../src/app/api/nexus/strata/assessment/result/route";
import {
  hasSubmittedExamAttempt,
  isServerAuthorizedTutorSession,
  stripAnswerKeysFromExamSession,
  stripAnswerKeysFromQuestionList,
  stripAnswerKeysFromSectionPayload,
  validateUpsertPayloadIntegrity,
} from "../src/lib/security/assessmentIntegrity";
import {
  DevFixtureProvider,
} from "../src/lib/frontend-data/devFixtureProvider";
import {
  LiveBackendUnavailableProvider,
  LiveProviderUnavailableError,
  createDefaultFrontendDataProvider,
  isSimulatedModeAllowed,
  setFrontendDataProvider,
} from "../src/lib/frontend-data/service";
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

function makeLearnerAuthResponse(
  pathway: "NCLEX_RN" | "NCLEX_PN" = "NCLEX_RN",
  id = 404,
  guidId = "learner-l21-guid"
) {
  return new Response(
    JSON.stringify({
      id,
      guidId,
      email: `learner.${id}@prepford.test`,
      role: "learner",
      pathway,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}

function makeRichExamSession(overrides?: {
  selectedMode?: string;
  tutorEnabled?: boolean;
  status?: string;
  reviewable?: boolean;
  ownerId?: number;
  ownerGuid?: string;
  pathway?: "NCLEX_RN" | "NCLEX_PN";
  examActions?: Array<Record<string, unknown>>;
}) {
  const cfg = overrides?.pathway === "NCLEX_PN" ? NCLEX_PN_CONFIG : NCLEX_RN_CONFIG;
  return {
    exam: {
      id: 22,
      guidId: "exam-guid-22",
      userId: overrides?.ownerId ?? 404,
      userGuidId: overrides?.ownerGuid ?? "learner-l21-guid",
      assessmentId: cfg.assessmentId,
      assessmentGuidId: cfg.assessmentGuidId,
      selectedMode: overrides?.selectedMode ?? "Exam",
      status: overrides?.status ?? "InProgress",
      totalScore: 95,
      correctCount: 19,
      scoreWeight: 1,
    },
    design: {
      id: 1,
      guidId: "design-1",
      reviewable: overrides?.reviewable ?? true,
    },
    modes: [
      {
        id: 1,
        guidId: "mode-tutor",
        mode: "Tutor",
        isEnabled: overrides?.tutorEnabled ?? false,
      },
      {
        id: 2,
        guidId: "mode-exam",
        mode: "Exam",
        isEnabled: true,
      },
    ],
    examActions: overrides?.examActions ?? [],
    sections: [
      {
        id: 1,
        guidId: "sec-1",
        name: "Clinical Judgment",
        questions: [
          {
            id: 201,
            guidId: "q-201",
            questionText: "Top-level stem",
            correctOptionIds: [1001],
            correctAnswer: "A",
            isCorrect: true,
            scoreWeight: 2,
            rationale: "SECRET_TOP_RATIONALE",
            clinicalTakeaway: "SECRET_TAKEAWAY",
            questionOptions: [
              {
                id: 1001,
                guidId: "opt-1",
                option: "A",
                answerContent: "Option A",
                explanation: "SECRET_OPT_EXP",
                isCorrect: true,
              },
            ],
            questionCorrectAnswers: [
              {
                id: 9001,
                questionId: 201,
                questionOptionId: 1001,
                isCorrect: true,
                description: "SECRET_DESC",
                hint: "SECRET_HINT",
              },
            ],
            questionMatrices: [
              {
                id: 701,
                cells: [
                  {
                    id: 801,
                    isCorrect: true,
                    scoreWeight: 1,
                    explanation: "SECRET_CELL_EXP",
                  },
                ],
              },
            ],
            subQuestions: [
              {
                id: 202,
                correctAnswer: "B",
                rationale: "SECRET_NESTED_RATIONALE",
                questionCorrectAnswers: [{ id: 9002, isCorrect: true }],
              },
            ],
          },
        ],
      },
    ],
  };
}

// 1. Tutor mode URL parameter bypass prevention
test("Phase L.2.1 (TUTOR-01): ?dynamicExamMode=tutor CANNOT unlock answer keys when server session selectedMode is Exam", async () => {
  await withMockFetch(
    async (url) => {
      if (String(url).includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_RN");
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: makeRichExamSession({ selectedMode: "Exam", tutorEnabled: false, status: "InProgress" }),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      const res = await examGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/exam?fetchtype=live&identifier=exam-guid-22&dynamicExamMode=tutor",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(res.status, 200);
      const body = await res.json();
      const q = body.data.sections[0].questions[0];
      assert.deepEqual(q.questionCorrectAnswers, []);
      assert.equal("correctOptionIds" in q, false);
      assert.equal("correctAnswer" in q, false);
      assert.equal("rationale" in q, false);
      assert.equal("clinicalTakeaway" in q, false);
      assert.equal("totalScore" in body.data.exam, false);
      assert.equal("explanation" in q.questionOptions[0], false);
      assert.equal("isCorrect" in q.questionOptions[0], false);
      assert.equal("isCorrect" in q.questionMatrices[0].cells[0], false);
      assert.deepEqual(q.subQuestions[0].questionCorrectAnswers, []);
      assert.equal("rationale" in q.subQuestions[0], false);
    }
  );
});

test("Phase L.2.1 (TUTOR-02): server-authorized Tutor session preserves answer keys", async () => {
  const tutorSession = makeRichExamSession({
    selectedMode: "Tutor",
    tutorEnabled: true,
    status: "InProgress",
  });
  assert.equal(isServerAuthorizedTutorSession(tutorSession), true);

  await withMockFetch(
    async (url) => {
      if (String(url).includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_RN");
      }
      return new Response(JSON.stringify({ success: true, data: tutorSession }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    },
    async () => {
      const res = await examGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/exam?fetchtype=live&identifier=exam-guid-22&dynamicExamMode=tutor",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.data.sections[0].questions[0].questionCorrectAnswers.length, 1);
    }
  );
});

// 2. Review authorization & false-positive prevention
test("Phase L.2.1 (REVIEW-01): pause/flag isAttempted, Expired, Failed, and non-reviewable attempts NEVER unlock Review keys", () => {
  const pausedWithAttemptedFlag = makeRichExamSession({
    status: "InProgress",
    examActions: [
      { actionType: "ActionExamPause", isAttempted: true, status: "Paused" },
    ],
  });
  assert.equal(hasSubmittedExamAttempt(pausedWithAttemptedFlag), false);
  const strippedPaused = stripAnswerKeysFromExamSession(pausedWithAttemptedFlag, {
    mode: "review",
  }) as { sections: Array<{ questions: Array<{ questionCorrectAnswers: unknown[] }> }> };
  assert.deepEqual(strippedPaused.sections[0].questions[0].questionCorrectAnswers, []);

  const expired = makeRichExamSession({
    status: "Expired",
    examActions: [{ actionType: "ActionExamSubmit", status: "Expired" }],
  });
  assert.equal(hasSubmittedExamAttempt(expired), false);

  const failed = makeRichExamSession({ status: "Failed" });
  assert.equal(hasSubmittedExamAttempt(failed), false);

  const nonReviewableSubmitted = makeRichExamSession({
    status: "Submitted",
    reviewable: false,
  });
  assert.equal(hasSubmittedExamAttempt(nonReviewableSubmitted), false);

  const genuineSubmitted = makeRichExamSession({
    status: "Submitted",
    reviewable: true,
    examActions: [{ actionType: "ActionExamSubmit", status: "Submitted" }],
  });
  assert.equal(hasSubmittedExamAttempt(genuineSubmitted), true);
  const allowedReview = stripAnswerKeysFromExamSession(genuineSubmitted, {
    mode: "review",
  }) as { sections: Array<{ questions: Array<{ questionCorrectAnswers: unknown[] }> }> };
  assert.equal(allowedReview.sections[0].questions[0].questionCorrectAnswers.length, 1);
});

// 3. Section & Question bank answer-key stripping
test("Phase L.2.1 (KEY-04): section and question routes strip nested answer keys and client identity params", async () => {
  let capturedUrl = "";
  await withMockFetch(
    async (url) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_RN");
      }
      capturedUrl = urlStr;
      if (urlStr.includes("/sections/list/")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: makeRichExamSession().sections,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: makeRichExamSession().sections[0].questions[0],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      const secRes = await sectionGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/section?fetchtype=distinct&userId=9999",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(secRes.status, 200);
      assert.equal(capturedUrl.includes("userId=9999"), false);
      const secBody = await secRes.json();
      assert.deepEqual(secBody.data.items[0].questions[0].questionCorrectAnswers, []);
      assert.equal("rationale" in secBody.data.items[0].questions[0], false);

      const qRes = await questionGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/question?fetchtype=relative&userGuidId=other",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(qRes.status, 200);
      assert.equal(capturedUrl.includes("userGuidId=other"), false);
      const qBody = await qRes.json();
      assert.deepEqual(qBody.data.questionCorrectAnswers, []);
      assert.equal("correctOptionIds" in qBody.data, false);
    }
  );

  // Malformed inputs fail safely
  assert.equal(stripAnswerKeysFromQuestionList(null), null);
  assert.equal(stripAnswerKeysFromSectionPayload("unexpected"), "unexpected");
});

// 4. Cross-account ownership & 3xx redirect rejection
test("Phase L.2.1 (OWN-01): exam?fetchtype=live rejects another learner's session (403) and backend 3xx redirects (401)", async () => {
  // Another learner owns the exam
  await withMockFetch(
    async (url) => {
      if (String(url).includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_RN", 404, "learner-404");
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: makeRichExamSession({ ownerId: 999, ownerGuid: "other-learner" }),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    },
    async () => {
      const res = await examGET(
        new NextRequest(
          "http://localhost/api/nexus/strata/assessment/exam?fetchtype=live&identifier=exam-guid-22",
          {
            headers: {
              "x-casto-line": "valid-line",
              "x-casto-badge": "valid-badge",
            },
          }
        )
      );
      assert.equal(res.status, 403);
    }
  );

  // Backend 302 redirect on auth check fails closed with 401
  await withMockFetch(
    async () => new Response(null, { status: 302, headers: { Location: "https://evil.test" } }),
    async () => {
      const res = await resultGET(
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
      assert.equal(res.status, 401);
    }
  );
});

// 5. Nested forged scoring & strict SATA validation
test("Phase L.2.1 (SCORE-02): nested forged fields and malformed SATA payloads are rejected with 400", async () => {
  // Nested forged fields
  const nestedForged = [
    { answer: { optionId: 1, isCorrect: true } },
    { answer: [{ id: 1, scoreWeight: 5 }] },
    { metadata: { user_id: 999 } },
    { is_passed: true },
    { rawScore: 100 },
  ];

  for (const patch of nestedForged) {
    const res = validateUpsertPayloadIntegrity(
      {
        actionGroup: "ExamAnswers",
        submissionType: "ActionSingleChoice",
        examId: 10,
        questionId: 101,
        answer: 1001,
        ...patch,
      },
      "ExamAnswers"
    );
    assert.equal(res.valid, false, `Expected nested forged payload to fail: ${JSON.stringify(patch)}`);
  }

  // SATA edge cases (RN and PN)
  const invalidSata = [
    { answer: [] },
    { answer: [101], requiredSelectionCount: 2 },
    { answer: [101, 102, 103], requiredSelectionCount: 2 },
    { answer: [101, "101"] },
    { answer: [null, 102] },
    { answer: ["", "opt-2"] },
    { answer: [101, 102], requiredSelectionCount: 0 },
    { answer: [101, 102], requiredSelectionCount: -1 },
    { answer: [101, 102], requiredSelectionCount: "2" },
    { answer: [101, 102], requiredSelectionCount: 1.5 },
  ];

  for (const bad of invalidSata) {
    const res = validateUpsertPayloadIntegrity(
      {
        actionGroup: "ExamAnswers",
        submissionType: "ActionCaseBasedMultipleSelect",
        examId: 10,
        questionId: 101,
        ...bad,
      },
      "ExamAnswers"
    );
    assert.equal(res.valid, false, `Expected invalid SATA to fail: ${JSON.stringify(bad)}`);
  }

  // Valid SATA succeeds
  const validSata = validateUpsertPayloadIntegrity(
    {
      actionGroup: "ExamAnswers",
      submissionType: "ActionMultipleSelect",
      examId: 10,
      questionId: 101,
      answer: [101, 102, 103],
      requiredSelectionCount: 3,
    },
    "ExamAnswers"
  );
  assert.equal(validSata.valid, true);

  // End-to-end route rejection on nested forged field
  let backendCalled = false;
  await withMockFetch(
    async (url) => {
      if (String(url).includes("/api/castoline/system/user/list/current")) {
        return makeLearnerAuthResponse("NCLEX_PN");
      }
      backendCalled = true;
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    },
    async () => {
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
            questionId: 101,
            answer: { selected: 1001, score: 100 },
          }),
        })
      );
      assert.equal(res.status, 400);
      assert.equal(backendCalled, false);
    }
  );
});

// 6. Simulated provider isolation
test("Phase L.2.1 (SIM-01): production mode isolates DevFixtureProvider and fails closed without DEV_QUESTIONS fallback", async () => {
  assert.equal(isSimulatedModeAllowed("production"), false);
  assert.equal(isSimulatedModeAllowed("development"), true);
  assert.equal(isSimulatedModeAllowed("test"), true);

  const prodProvider = createDefaultFrontendDataProvider("production");
  assert.equal(prodProvider instanceof LiveBackendUnavailableProvider, true);
  assert.equal(prodProvider.isSimulated, false);
  assert.deepEqual(prodProvider.capabilities, {
    simulatedAssessment: false,
    liveQuestionDelivery: false,
    serverAuthoritativeScoring: false,
    persistentAttemptStorage: false,
    authoritativeResultRetrieval: false,
  });

  await assert.rejects(
    () => prodProvider.listQuestions("NCLEX_RN"),
    (err: unknown) => err instanceof LiveProviderUnavailableError
  );
  await assert.rejects(
    () => prodProvider.signInAsDevRole("learner_rn"),
    (err: unknown) => err instanceof LiveProviderUnavailableError
  );

  const devProvider = new DevFixtureProvider();
  assert.equal(devProvider.isSimulated, true);
  assert.equal(devProvider.capabilities.simulatedAssessment, true);
  assert.equal(devProvider.capabilities.serverAuthoritativeScoring, false);

  assert.throws(() => {
    setFrontendDataProvider(devProvider, "production");
  }, /cannot be activated in production/i);
});
