import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Polyfill React global for files compiled with classic JSX transform under tsx
(globalThis as unknown as { React: typeof React }).React = React;

// Polyfill browser globals needed by client question renderers during SSR/Node test mounting
if (typeof globalThis.sessionStorage === "undefined") {
  const store = new Map<string, string>();
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
}

import { LiveExamActionProvider } from "@/lib/contexts/web/assessment/live/useLiveExamActionContext";
import type { StrataSessionQuestionFull } from "@/lib/hooks/nexus/strata/assessment/learning/exams/live/useLiveStrataExamsHook";

import { SingleChoiceQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/singleChoice";
import { MultipleSelectQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/multipleSelect";
import { TrueFalseQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/trueFalse";
import { NumericResponseQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/numericResponse";
import { MatchingQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/matching";
import { OrderingNumberQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/orderingNumber";
import { OrderingItemQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/orderingItem";
import { OrderingDragDropQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/orderingDragDrop";
import { DynamicImageQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/dynamicImage";
import { MultipleImageQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/multipleImage";
import { BlankSelectQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/blankSelect";
import { BlankFillQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/blankFill";
import { HotspotQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/hotspot";
import { OpenEndedQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/openEnded";
import { HighLightQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/highLight";
import { AudioBasedQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/audioBased";
import { VideoBasedQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/videoBased";
import { MatrixSingleChoiceQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/matrixSingleChoice";
import { MatrixMultipleSelectQuestion } from "@/app/web/(livexams)/partials/questiontypes/standalone/matrixMultipleSelect";
import { CaseBasedDynamics } from "@/app/web/(livexams)/partials/questiontypes/merged/CaseBasedDynamics";
import { CaseBasedStencil } from "@/app/web/(livexams)/partials/questiontypes/stencil/caseBased";

import { ExamTimer } from "@/components/exam/ExamTimer";
import { formatCountdownTime, formatElapsedTime, getTimerStatus } from "@/components/exam/examThemeTokens";
import { FrontendExamRunner } from "@/components/assessments/FrontendExamRunner";
import { computeReadinessTier, selectNextSimulatedCatQuestion } from "@/lib/frontend-data/service";
import type { FrontendQuestion } from "@/lib/frontend-data/types";

function makeBaseQuestion(overrides: Partial<StrataSessionQuestionFull> = {}): StrataSessionQuestionFull {
  return {
    id: 101,
    guidId: "q-guid-101",
    type: "SingleChoice",
    questionText: "<p>A nurse is caring for a client with acute dyspnea. What is the priority action?</p>",
    metaQuestionText: "",
    rationale: "<p>Airway and oxygenation assessment is the priority using ABCs.</p>",
    questionOptions: [
      { id: 1, guidId: "o1", label: "A", answerContent: "Elevate the head of the bed", answerImage: null, prerequisites: null, order: 1 } as never,
      { id: 2, guidId: "o2", label: "B", answerContent: "Document findings in EHR", answerImage: null, prerequisites: null, order: 2 } as never,
    ],
    questionCorrectAnswers: [
      { id: 1, questionOptionId: 1, isCorrect: true, answerText: "Elevate the head of the bed" } as never,
    ],
    questionContents: [],
    questionActions: [],
    savedUserAnswer: null,
    ...overrides,
  } as StrataSessionQuestionFull;
}

function renderWithProvider(node: React.ReactElement): string {
  return renderToStaticMarkup(
    React.createElement(LiveExamActionProvider, null, node)
  );
}

const COMMON_PROPS = {
  questionNumber: 1,
  examId: 500,
  examGuidId: "exam-guid-500",
  sectionId: 10,
  sectionGuidId: "sec-guid-10",
};

test("N53A-RENDERERS-01: All 21 question-type renderers mount cleanly with realistic fixtures across Exam and Review modes", () => {
  const cases: Array<{ name: string; render: (mode: string) => string; expectText: string }> = [
    {
      name: "singleChoice",
      render: (mode) => renderWithProvider(React.createElement(SingleChoiceQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 1, type: "SingleChoice" }) })),
      expectText: "Elevate the head of the bed",
    },
    {
      name: "multipleSelect",
      render: (mode) => renderWithProvider(React.createElement(MultipleSelectQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 2, type: "MultipleSelect" }) })),
      expectText: "Elevate the head of the bed",
    },
    {
      name: "trueFalse",
      render: (mode) => renderWithProvider(React.createElement(TrueFalseQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 3, type: "TrueFalse" }) })),
      expectText: "Elevate the head of the bed",
    },
    {
      name: "numericResponse",
      render: (mode) => renderWithProvider(React.createElement(NumericResponseQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 4, type: "NumericResponse", questionCorrectAnswers: [{ id: 1, answerText: "25", isCorrect: true } as never] }) })),
      expectText: "priority action",
    },
    {
      name: "matching",
      render: (mode) => renderWithProvider(React.createElement(MatchingQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 5, type: "Matching" }) })),
      expectText: "priority action",
    },
    {
      name: "orderingNumber",
      render: (mode) => renderWithProvider(React.createElement(OrderingNumberQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 6, type: "OrderingNumber" }) })),
      expectText: "priority action",
    },
    {
      name: "orderingItem",
      render: (mode) => renderWithProvider(React.createElement(OrderingItemQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 7, type: "OrderingItem" }) })),
      expectText: "priority action",
    },
    {
      name: "orderingDragDrop",
      render: (mode) => renderWithProvider(React.createElement(OrderingDragDropQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 8, type: "OrderingDragDrop" }) })),
      expectText: "priority action",
    },
    {
      name: "dynamicImage",
      render: (mode) => renderWithProvider(React.createElement(DynamicImageQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 9, type: "DynamicImage" }) })),
      expectText: "priority action",
    },
    {
      name: "multipleImage",
      render: (mode) => renderWithProvider(React.createElement(MultipleImageQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 10, type: "MultipleImage" }) })),
      expectText: "priority action",
    },
    {
      name: "blankSelect",
      render: (mode) => renderWithProvider(React.createElement(BlankSelectQuestion, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 11,
          type: "BlankSelect",
          questionContents: [{ id: 1, prerequisites: "BlankSelectData", title: "The nurse should [[1]] immediately." } as never],
          questionOptions: [{ id: 11, label: "1", data: "Blank1", answerContent: "assess airway", prerequisites: "1" } as never],
        }),
      })),
      expectText: "priority action",
    },
    {
      name: "blankFill",
      render: (mode) => renderWithProvider(React.createElement(BlankFillQuestion, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 12,
          type: "BlankFill",
          questionOptions: [{ id: 12, answerContent: "Normal saline is [[1]] percent NaCl.", prerequisites: "BlankFillData" } as never],
          questionCorrectAnswers: [{ id: 12, answerText: "0.9", isCorrect: true } as never],
        }),
      })),
      expectText: "priority action",
    },
    {
      name: "hotspot",
      render: (mode) => renderWithProvider(React.createElement(HotspotQuestion, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 13,
          type: "Hotspot",
          questionContents: [{ id: 13, prerequisites: "HotspotImage", fileUrl: "/prepford-logo.png" } as never],
        }),
      })),
      expectText: "priority action",
    },
    {
      name: "openEnded",
      render: (mode) => renderWithProvider(React.createElement(OpenEndedQuestion, { ...COMMON_PROPS, mode, q: makeBaseQuestion({ id: 14, type: "OpenEnded" }) })),
      expectText: "priority action",
    },
    {
      name: "highLight",
      render: (mode) => renderWithProvider(React.createElement(HighLightQuestion, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 15,
          type: "HighLight",
          questionContents: [{ id: 15, prerequisites: "HighLightData", title: "Client reports <span data-token='t1'>chest pain</span>." } as never],
        }),
      })),
      expectText: "priority action",
    },
    {
      name: "audioBased",
      render: (mode) => renderWithProvider(React.createElement(AudioBasedQuestion, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 16,
          type: "AudioBased",
          questionContents: [{ id: 16, prerequisites: "AudioData", fileUrl: "/sample.mp3" } as never],
        }),
      })),
      expectText: "priority action",
    },
    {
      name: "videoBased",
      render: (mode) => renderWithProvider(React.createElement(VideoBasedQuestion, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 17,
          type: "VideoBased",
          questionContents: [{ id: 17, prerequisites: "VideoData", fileUrl: "/sample.mp4" } as never],
        }),
      })),
      expectText: "priority action",
    },
    {
      name: "matrixSingleChoice",
      render: (mode) => renderWithProvider(React.createElement(MatrixSingleChoiceQuestion, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 18,
          type: "MatrixSingleChoice",
          questionOptions: [
            { id: 181, label: "Row 1", answerContent: "Hypotension", prerequisites: "row" } as never,
            { id: 182, label: "Col 1", answerContent: "Indicated", prerequisites: "col" } as never,
          ],
        }),
      })),
      expectText: "priority action",
    },
    {
      name: "matrixMultipleSelect",
      render: (mode) => renderWithProvider(React.createElement(MatrixMultipleSelectQuestion, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 19,
          type: "MatrixMultipleSelect",
          questionOptions: [
            { id: 191, label: "Row 1", answerContent: "Tachycardia", prerequisites: "row" } as never,
            { id: 192, label: "Col 1", answerContent: "Expected", prerequisites: "col" } as never,
          ],
        }),
      })),
      expectText: "priority action",
    },
    {
      name: "CaseBasedDynamics",
      render: (mode) => renderWithProvider(React.createElement(CaseBasedDynamics, {
        ...COMMON_PROPS,
        mode,
        q: makeBaseQuestion({
          id: 20,
          type: "CaseBasedSingleChoice",
          questionContents: [{ id: 201, prerequisites: "CaseBasedData", title: "Nurses Notes", content: "<p>Vital signs stable.</p>" } as never],
        }),
      })),
      expectText: "Elevate the head of the bed",
    },
    {
      name: "caseBasedStencil",
      render: (mode) => renderWithProvider(React.createElement(CaseBasedStencil, {
        ...COMMON_PROPS,
        mode,
        InnerQuestion: SingleChoiceQuestion,
        q: makeBaseQuestion({
          id: 21,
          type: "CaseBasedSingleChoice",
          questionContents: [{ id: 211, prerequisites: "CaseBasedData", title: "Labs", content: "<p>Potassium 3.2 mEq/L</p>" } as never],
        }),
      })),
      expectText: "Labs",
    },
  ];

  assert.equal(cases.length, 21, "Must cover all 21 question-type renderers");

  for (const item of cases) {
    const examHtml = item.render("exam");
    assert.ok(examHtml.length > 0, `${item.name} must render non-empty HTML in exam mode`);
    assert.ok(examHtml.includes(item.expectText), `${item.name} must render expected content "${item.expectText}"`);

    const reviewHtml = item.render("review");
    assert.ok(reviewHtml.length > 0, `${item.name} must render non-empty HTML in review mode`);
  }
});

test("N53A-TIMER-02: ExamTimer handles normal, warning, critical, paused, timeUp, hidden, and elapsed states", () => {
  assert.equal(formatCountdownTime(3661), "01:01:01");
  assert.equal(formatCountdownTime(65), "01:05");
  assert.equal(formatElapsedTime(125), "02:05");

  assert.equal(getTimerStatus(600, 1200, {}), "normal");
  assert.equal(getTimerStatus(120, 1200, { timeWarning: true }), "warning");
  assert.equal(getTimerStatus(30, 1200, {}), "critical");
  assert.equal(getTimerStatus(0, 1200, { timeUp: true }), "critical");

  const normalHtml = renderToStaticMarkup(React.createElement(ExamTimer, { seconds: 600, totalSeconds: 1200 }));
  assert.ok(normalHtml.includes('role="timer"'));
  assert.ok(normalHtml.includes("10:00"));
  assert.ok(normalHtml.includes("tabular-nums"));

  const pausedHtml = renderToStaticMarkup(React.createElement(ExamTimer, { seconds: 600, totalSeconds: 1200, paused: true }));
  assert.ok(pausedHtml.includes("Paused"));

  const timeUpHtml = renderToStaticMarkup(React.createElement(ExamTimer, { seconds: 0, totalSeconds: 1200, timeUp: true }));
  assert.ok(timeUpHtml.includes("Time&#x27;s Up"));

  const hiddenHtml = renderToStaticMarkup(React.createElement(ExamTimer, { seconds: 600, totalSeconds: 1200, hidden: true }));
  assert.ok(hiddenHtml.includes("Hidden"));
});

test("N53A-MODES-03: FrontendExamRunner renders CAT, RAT, and StandAlone across Exam and Tutor modes for RN and PN", () => {
  const pool: FrontendQuestion[] = [
    {
      id: "q1",
      pathway: "NCLEX_RN",
      format: "single-choice",
      stem: "Which finding requires immediate intervention?",
      options: [
        { id: "a", label: "A", text: "SpO2 86%" },
        { id: "b", label: "B", text: "Temp 37.0 C" },
      ],
      correctOptionIds: ["a"],
      rationale: "Hypoxemia is an immediate airway/breathing priority.",
      clinicalTakeaway: "Airway and oxygenation come first.",
      clientNeedCode: "PI",
      subjectId: "med-surg",
      difficulty: "moderate",
    },
    {
      id: "q2",
      pathway: "NCLEX_RN",
      format: "sata",
      stem: "Select all appropriate nursing interventions (Select 2).",
      options: [
        { id: "a", label: "A", text: "Administer oxygen" },
        { id: "b", label: "B", text: "Raise head of bed" },
        { id: "c", label: "C", text: "Place supine" },
      ],
      correctOptionIds: ["a", "b"],
      requiredSelectionCount: 2,
      rationale: "Oxygen and upright positioning improve ventilation.",
      clinicalTakeaway: "Upright positioning optimizes lung expansion.",
      clientNeedCode: "PI",
      subjectId: "med-surg",
      difficulty: "hard",
    },
  ];

  const catHtml = renderToStaticMarkup(
    React.createElement(FrontendExamRunner, {
      pathway: "NCLEX_RN",
      mode: "cat",
      deliveryMode: "assessment",
      title: "RN CAT",
      questionPool: pool,
      targetCount: 2,
      onComplete: async () => {},
      onExit: () => {},
    })
  );
  assert.ok(catHtml.includes("NCLEX-RN"));
  assert.ok(/exam/i.test(catHtml));

  const ratHtml = renderToStaticMarkup(
    React.createElement(FrontendExamRunner, {
      pathway: "NCLEX_PN",
      mode: "rat",
      deliveryMode: "assessment",
      title: "PN RAT",
      questionPool: pool.map((q) => ({ ...q, pathway: "NCLEX_PN" as const })),
      targetCount: 2,
      onComplete: async () => {},
      onExit: () => {},
    })
  );
  assert.ok(ratHtml.includes("NCLEX-PN"));
  assert.ok(ratHtml.includes("RAT"));
  assert.ok(ratHtml.includes("Question 1 of 2"));

  const tutorHtml = renderToStaticMarkup(
    React.createElement(FrontendExamRunner, {
      pathway: "NCLEX_RN",
      mode: "standalone",
      deliveryMode: "tutor",
      title: "RN StandAlone Tutor",
      questionPool: pool,
      targetCount: 2,
      onComplete: async () => {},
      onExit: () => {},
    })
  );
  assert.ok(/tutor/i.test(tutorHtml));
  assert.ok(tutorHtml.includes("Check Answer"));

  // Adaptive CAT selection & RAT readiness tier checks
  const nextHard = selectNextSimulatedCatQuestion(pool, new Set(["q1"]), true, "moderate");
  assert.equal(nextHard.question?.id, "q2");
  const tier = computeReadinessTier(82);
  assert.ok(tier.length > 0);
});
