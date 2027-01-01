"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Flag,
  FlaskConical,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import {
  findFirstInvalidSataResponse,
  validateSataSelectionCount,
} from "@/lib/utils/exams/examContract";
import {
  computeReadinessTier,
  selectNextSimulatedCatQuestion,
} from "@/lib/frontend-data/service";
import type {
  AssessmentMode,
  ClientNeedScoreSlice,
  ExamDeliveryMode,
  FrontendAssessmentAttempt,
  FrontendQuestion,
  NclexPathwayId,
  QuestionDifficulty,
} from "@/lib/frontend-data/types";
import { ProgressBar } from "@/components/ui/progress";
import { ExamTimer } from "@/components/exam/ExamTimer";
import { ExamPathwayBadge, ExamModeBadge } from "@/components/exam/ExamPathwayBadge";
import { EXAM_BUTTON_VARIANTS } from "@/components/exam/examThemeTokens";

function isAnswerCorrect(question: FrontendQuestion, selected: string[]): boolean {
  if (selected.length !== question.correctOptionIds.length) return false;
  const sortedSel = [...selected].sort();
  const sortedCor = [...question.correctOptionIds].sort();
  return sortedSel.every((v, i) => v === sortedCor[i]);
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function FrontendExamRunner({
  pathway,
  mode,
  deliveryMode,
  title,
  questionPool,
  targetCount,
  onComplete,
  onExit,
}: {
  pathway: NclexPathwayId;
  mode: AssessmentMode;
  deliveryMode: ExamDeliveryMode;
  title: string;
  questionPool: FrontendQuestion[];
  targetCount: number;
  onComplete: (attempt: FrontendAssessmentAttempt) => Promise<void>;
  onExit: () => void;
}) {
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const effectiveTarget = Math.max(1, Math.min(targetCount, questionPool.length));

  // For CAT we build the sequence adaptively one item at a time; for RAT/StandAlone we fix the sequence upfront
  const [sequence, setSequence] = useState<FrontendQuestion[]>(() => {
    if (mode === "cat") {
      const first = selectNextSimulatedCatQuestion(questionPool, new Set(), null, "moderate");
      return first.question ? [first.question] : [];
    }
    return questionPool.slice(0, effectiveTarget);
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [showNotes, setShowNotes] = useState(false);
  const [showTimer, setShowTimer] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sataError, setSataError] = useState<string | null>(null);
  const [startedAt] = useState(() => new Date().toISOString());
  const [catProgression, setCatProgression] = useState<
    { itemIndex: number; difficulty: QuestionDifficulty; correct: boolean }[]
  >([]);
  const [submittedAttempt, setSubmittedAttempt] = useState<FrontendAssessmentAttempt | null>(null);
  const [reviewMode, setReviewMode] = useState(false);

  useEffect(() => {
    if (submittedAttempt) return;
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [submittedAttempt]);

  const currentQuestion = sequence[currentIndex];
  const selectedOptions = useMemo(
    () => (currentQuestion ? answers[currentQuestion.id] ?? [] : []),
    [answers, currentQuestion]
  );
  const isChecked = currentQuestion ? Boolean(checkedIds[currentQuestion.id]) : false;

  const toggleOption = (optionId: string) => {
    if (!currentQuestion || submittedAttempt) return;
    if (deliveryMode === "tutor" && isChecked) return;
    setSataError(null);

    if (currentQuestion.format === "sata") {
      const exists = selectedOptions.includes(optionId);
      const next = exists
        ? selectedOptions.filter((id) => id !== optionId)
        : [...selectedOptions, optionId];

      // Enforce exact SATA upper bound immediately if specified
      if (
        !exists &&
        currentQuestion.requiredSelectionCount &&
        next.length > currentQuestion.requiredSelectionCount
      ) {
        setSataError(
          `This SATA question requires selecting exactly ${currentQuestion.requiredSelectionCount} options.`
        );
        return;
      }
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: next }));
    } else {
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: [optionId] }));
    }
  };

  const validateCurrentSata = (): boolean => {
    if (!currentQuestion || currentQuestion.format !== "sata") return true;
    const result = validateSataSelectionCount(
      selectedOptions.length,
      currentQuestion.requiredSelectionCount ?? null
    );
    if (!result.valid) {
      setSataError(result.error ?? "Please check your SATA selection count.");
      return false;
    }
    setSataError(null);
    return true;
  };

  const handleCheckTutorAnswer = () => {
    if (!currentQuestion) return;
    if (!validateCurrentSata()) return;
    setCheckedIds((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const handleNext = () => {
    if (!currentQuestion) return;
    if (!validateCurrentSata()) return;

    if (mode === "cat") {
      const correct = isAnswerCorrect(currentQuestion, selectedOptions);
      const nextProg = [
        ...catProgression.filter((p) => p.itemIndex !== currentIndex + 1),
        { itemIndex: currentIndex + 1, difficulty: currentQuestion.difficulty, correct },
      ];
      setCatProgression(nextProg);

      if (sequence.length < effectiveTarget && currentIndex === sequence.length - 1) {
        const asked = new Set(sequence.map((q) => q.id));
        const nextPick = selectNextSimulatedCatQuestion(
          questionPool,
          asked,
          correct,
          currentQuestion.difficulty
        );
        if (nextPick.question) {
          setSequence((prev) => [...prev, nextPick.question!]);
          setCurrentIndex((i) => i + 1);
          setSataError(null);
          return;
        }
      }
    }

    if (currentIndex < sequence.length - 1) {
      setCurrentIndex((i) => i + 1);
      setSataError(null);
    }
  };

  const handleToggleFlag = () => {
    if (!currentQuestion) return;
    setFlaggedIds((prev) =>
      prev.includes(currentQuestion.id)
        ? prev.filter((id) => id !== currentQuestion.id)
        : [...prev, currentQuestion.id]
    );
  };

  const handleSubmit = async () => {
    const invalidSataResponse = findFirstInvalidSataResponse(sequence, answers);
    if (invalidSataResponse) {
      setCurrentIndex(invalidSataResponse.questionIndex);
      setSataError(invalidSataResponse.error);
      return;
    }

    let correctCount = 0;
    const cnMap = new Map<string, { correct: number; total: number }>();

    const finalProgression =
      mode === "cat"
        ? sequence.map((q, idx) => {
            const ok = isAnswerCorrect(q, answers[q.id] ?? []);
            return { itemIndex: idx + 1, difficulty: q.difficulty, correct: ok };
          })
        : undefined;

    for (const q of sequence) {
      const ok = isAnswerCorrect(q, answers[q.id] ?? []);
      if (ok) correctCount += 1;
      const cur = cnMap.get(q.clientNeedCode) ?? { correct: 0, total: 0 };
      cur.total += 1;
      if (ok) cur.correct += 1;
      cnMap.set(q.clientNeedCode, cur);
    }

    const scorePercent =
      sequence.length > 0 ? Math.round((correctCount / sequence.length) * 100) : 0;

    const clientNeedBreakdown: ClientNeedScoreSlice[] = Array.from(cnMap.entries()).map(
      ([code, val]) => {
        const def = profile.clientNeeds.find((c) => c.code === code);
        return {
          code,
          name: def?.name ?? code,
          correct: val.correct,
          total: val.total,
          scorePercent: val.total > 0 ? Math.round((val.correct / val.total) * 100) : null,
        };
      }
    );

    const attempt: FrontendAssessmentAttempt = {
      id: `att-${mode}-${Date.now()}`,
      pathway,
      mode,
      deliveryMode,
      title,
      startedAt,
      completedAt: new Date().toISOString(),
      durationSeconds: elapsedSeconds,
      totalQuestions: sequence.length,
      correctCount,
      scorePercent,
      readinessTier: mode === "rat" || mode === "cat" ? computeReadinessTier(scorePercent) : undefined,
      stoppingReason:
        mode === "cat"
          ? `Simulated CAT completed ${sequence.length} adaptive items (Dev Mode simulation)`
          : undefined,
      difficultyProgression: finalProgression,
      clientNeedBreakdown,
      questionIds: sequence.map((q) => q.id),
      answersByQuestionId: answers,
      flaggedQuestionIds: flaggedIds,
      notesByQuestionId: notes,
      isSimulated: true,
    };

    await onComplete(attempt);
    setSubmittedAttempt(attempt);
  };

  if (!currentQuestion) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No questions matched your selected filter.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-xl bg-[#0A6265] px-4 py-2 text-sm font-semibold text-white hover:bg-[#193B42]"
        >
          Back to Configuration
        </button>
      </div>
    );
  }

  // ==================== RESULTS & REVIEW SCREEN ====================
  if (submittedAttempt) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#D6E9E3] bg-card p-6 shadow-xs dark:border-teal-900/60 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EDE2] px-3 py-1 text-xs font-bold text-[#C58B43] dark:bg-amber-950/60 dark:text-amber-200">
                <FlaskConical className="h-3.5 w-3.5" />
                Simulated {mode.toUpperCase()} Outcome (Client-Scored Practice — Not Official NCLEX)
              </span>
              <h2 className="mt-2 text-2xl font-bold text-[#193B42] dark:text-white">
                {submittedAttempt.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {submittedAttempt.correctCount} of {submittedAttempt.totalQuestions} correct ·{" "}
                Duration {formatSeconds(submittedAttempt.durationSeconds)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-extrabold text-[#0A6265] dark:text-teal-400">
                {submittedAttempt.scorePercent}%
              </p>
              {submittedAttempt.readinessTier && (
                <span className="mt-1 inline-block rounded-full bg-[#193B42] px-3 py-0.5 text-xs font-bold text-white dark:bg-teal-600">
                  Simulated Tier: {submittedAttempt.readinessTier}
                </span>
              )}
            </div>
          </div>

          {submittedAttempt.stoppingReason && (
            <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <strong>Adaptive Summary:</strong> {submittedAttempt.stoppingReason}
            </p>
          )}

          {/* Client Needs Breakdown */}
          <div className="mt-6">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Client Needs Performance Breakdown
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {submittedAttempt.clientNeedBreakdown.map((slice) => (
                <div
                  key={slice.code}
                  className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-900 dark:text-white">
                      {slice.code} — {slice.name}
                    </span>
                    <span className="text-teal-700 dark:text-teal-400">
                      {slice.scorePercent}% ({slice.correct}/{slice.total})
                    </span>
                  </div>
                  <ProgressBar
                    value={slice.scorePercent ?? 0}
                    tone={(slice.scorePercent ?? 0) >= 70 ? "emerald" : "amber"}
                    size="sm"
                    className="mt-2"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setReviewMode((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A6265] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#193B42]"
            >
              <Eye className="h-4 w-4" />
              {reviewMode ? "Hide Question Rationales" : "Review All Questions & Rationales"}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Return to {mode.toUpperCase()} Hub
            </button>
          </div>
        </div>

        {/* Full Question Rationale Review */}
        {reviewMode && (
          <div className="space-y-4">
            {sequence.map((q, idx) => {
              const userSel = submittedAttempt.answersByQuestionId[q.id] ?? [];
              const ok = isAnswerCorrect(q, userSel);
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-500">
                      Item {idx + 1} · {q.clientNeedCode} · {q.difficulty.toUpperCase()}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        ok
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200"
                      }`}
                    >
                      {ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {ok ? "Correct" : "Incorrect"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{q.stem}</p>
                  <ul className="mt-3 space-y-1.5 text-xs">
                    {q.options.map((opt) => {
                      const isCor = q.correctOptionIds.includes(opt.id);
                      const isPicked = userSel.includes(opt.id);
                      return (
                        <li
                          key={opt.id}
                          className={`rounded-lg border px-3 py-2 ${
                            isCor
                              ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100"
                              : isPicked
                                ? "border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-100"
                                : "border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400"
                          }`}
                        >
                          <strong>{opt.label}.</strong> {opt.text}
                          {isCor && <span className="ml-2 font-bold">(Correct)</span>}
                          {isPicked && !isCor && <span className="ml-2 font-bold">(Your Choice)</span>}
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-3 rounded-xl bg-teal-50/70 p-3 text-xs text-teal-950 dark:bg-teal-950/30 dark:text-teal-100">
                    <p className="font-bold">Clinical Rationale</p>
                    <p className="mt-1 leading-relaxed">{q.rationale}</p>
                    <p className="mt-2 font-semibold">Takeaway: {q.clinicalTakeaway}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ==================== ACTIVE EXAM RUNNER ====================
  const isFlagged = flaggedIds.includes(currentQuestion.id);
  const answeredCount = Object.values(answers).filter((a) => a.length > 0).length;
  const isLastItem =
    mode === "cat" ? sequence.length >= effectiveTarget && currentIndex === sequence.length - 1 : currentIndex === sequence.length - 1;

  return (
    <div className="space-y-4">
      {/* Top Exam Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#478684]/25 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ExamPathwayBadge
              pathwayLabel={pathway === "NCLEX_PN" ? "NCLEX-PN" : "NCLEX-RN"}
            />
            <ExamModeBadge mode={deliveryMode === "tutor" ? "tutor" : "exam"} />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#478684] dark:text-[#F4DCAE]">
              {mode.toUpperCase()}
            </span>
          </div>
          <p className="text-sm font-bold text-[#12353B] dark:text-white tabular-nums">
            Question {currentIndex + 1} of {effectiveTarget}
            {mode === "cat" && (
              <span className="ml-2 rounded-full bg-[#FBF9F4] border border-[#478684]/30 px-2 py-0.5 text-[11px] font-semibold uppercase text-[#12353B] dark:bg-slate-800 dark:text-slate-300">
                Simulated Band: {currentQuestion.difficulty}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExamTimer
            seconds={elapsedSeconds}
            variant="elapsed"
            hidden={!showTimer}
            onToggleHidden={() => setShowTimer((v) => !v)}
          />

          <button
            type="button"
            onClick={handleToggleFlag}
            aria-pressed={isFlagged}
            className={`${isFlagged ? EXAM_BUTTON_VARIANTS.warning : EXAM_BUTTON_VARIANTS.utility} px-2.5 py-1.5 text-xs`}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isFlagged ? "Flagged" : "Flag"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            aria-pressed={showNotes}
            className={`${showNotes ? EXAM_BUTTON_VARIANTS.secondary : EXAM_BUTTON_VARIANTS.utility} px-2.5 py-1.5 text-xs`}
          >
            <FileText className="h-3.5 w-3.5 text-[#245558] dark:text-[#F4DCAE]" aria-hidden="true" />
            <span>Scratchpad</span>
          </button>
        </div>
      </div>

      <ProgressBar
        value={currentIndex + 1}
        max={effectiveTarget}
        tone="teal"
        size="sm"
        label="Assessment progress"
      />

      {/* Question Card */}
      <div className="rounded-2xl border border-[#478684]/25 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-md bg-[#245558] px-2.5 py-0.5 font-bold text-white">
            {currentQuestion.clientNeedCode}
          </span>
          <span className="rounded-md bg-[#FBF9F4] border border-[#478684]/25 px-2.5 py-0.5 font-semibold text-[#12353B] dark:bg-slate-800 dark:text-slate-300">
            {currentQuestion.format === "sata"
              ? `Select All That Apply${
                  currentQuestion.requiredSelectionCount
                    ? ` (Select exactly ${currentQuestion.requiredSelectionCount})`
                    : ""
                }`
              : currentQuestion.format === "clinical-scenario"
                ? "Clinical Scenario"
                : "Single-Choice"}
          </span>
        </div>

        {currentQuestion.scenario && (
          <div className="mb-4 rounded-xl border border-[#478684]/30 bg-[#FBF9F4] p-3.5 text-sm text-[#12353B] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
            <p className="text-xs font-bold uppercase tracking-wider text-[#245558] dark:text-[#F4DCAE]">
              Clinical Scenario
            </p>
            <p className="mt-1">{currentQuestion.scenario}</p>
          </div>
        )}

        {currentQuestion.exhibit && (
          <div className="mb-4 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              Clinical Exhibit: {currentQuestion.exhibit.title}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {currentQuestion.exhibit.rows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between px-3.5 py-2 text-xs"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-300">{row.label}</span>
                  <span
                    className={`font-bold ${
                      row.flag === "critical" || row.flag === "low" || row.flag === "high"
                        ? "text-rose-700 dark:text-rose-400"
                        : "text-slate-900 dark:text-slate-100"
                    }`}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <h3 className="text-base font-semibold leading-relaxed text-slate-900 dark:text-white">
          {currentQuestion.stem}
        </h3>

        {/* Answer Options */}
        <div className="mt-4 space-y-2.5" role="group" aria-label="Answer choices">
          {currentQuestion.options.map((opt) => {
            const isSelected = selectedOptions.includes(opt.id);
            const showTutorState = deliveryMode === "tutor" && isChecked;
            const isCor = currentQuestion.correctOptionIds.includes(opt.id);

            let style =
              "border-slate-200 bg-white hover:border-[#478684] dark:border-slate-700 dark:bg-slate-900 dark:hover:border-[#478684]";
            if (showTutorState) {
              if (isCor) {
                style =
                  "border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-100";
              } else if (isSelected && !isCor) {
                style =
                  "border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-600 dark:bg-rose-950/30 dark:text-rose-100";
              }
            } else if (isSelected) {
              style =
                "border-[#245558] bg-[#FBF9F4] ring-1 ring-[#245558] dark:border-[#478684] dark:bg-[#245558]/20";
            }

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleOption(opt.id)}
                className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${style}`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                    isSelected
                      ? "bg-[#245558] text-white dark:bg-[#478684]"
                      : "bg-[#FBF9F4] border border-slate-200 text-[#12353B] dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {opt.label}
                </span>
                <span className="flex-1 text-slate-800 dark:text-slate-100">{opt.text}</span>
              </button>
            );
          })}
        </div>

        {sataError && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{sataError}</span>
          </div>
        )}

        {/* Tutor Mode Check & Rationale */}
        {deliveryMode === "tutor" && !isChecked && (
          <div className="mt-4">
            <button
              type="button"
              disabled={selectedOptions.length === 0}
              onClick={handleCheckTutorAnswer}
              className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-600 disabled:opacity-50"
            >
              Check Answer & View Rationale
            </button>
          </div>
        )}

        {deliveryMode === "tutor" && isChecked && (
          <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-teal-950 dark:border-teal-800 dark:bg-teal-950/30 dark:text-teal-100">
            <p className="font-bold">
              {isAnswerCorrect(currentQuestion, selectedOptions)
                ? "Correct — Clinical Rationale"
                : "Incorrect — Clinical Rationale"}
            </p>
            <p className="mt-1 leading-relaxed">{currentQuestion.rationale}</p>
            <p className="mt-2 font-semibold">Takeaway: {currentQuestion.clinicalTakeaway}</p>
          </div>
        )}

        {/* Scratchpad */}
        {showNotes && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <label
              htmlFor="exam-scratchpad"
              className="block text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              Clinical Scratchpad (Item {currentIndex + 1})
            </label>
            <textarea
              id="exam-scratchpad"
              rows={3}
              value={notes[currentQuestion.id] ?? ""}
              onChange={(e) =>
                setNotes((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
              }
              placeholder="Jot down key cues, lab trends, or elimination notes..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {/* Bottom Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#478684]/25 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentIndex === 0 || mode === "cat"}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className={`${EXAM_BUTTON_VARIANTS.secondary} px-3 py-2 text-xs`}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>
          <span className="text-xs text-slate-500 tabular-nums">
            Answered {answeredCount}/{effectiveTarget}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!isLastItem ? (
            <button
              type="button"
              onClick={handleNext}
              className={`${EXAM_BUTTON_VARIANTS.primary} px-4 py-2 text-xs`}
            >
              <span>Next Question</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className={`${EXAM_BUTTON_VARIANTS.primary} px-4 py-2 text-xs`}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Submit {mode.toUpperCase()}</span>
            </button>
          )}
        </div>
      </div>

      {/* Item Navigator Palette (RAT & StandAlone only; CAT is forward-only adaptive) */}
      {mode !== "cat" && (
        <div className="rounded-2xl border border-[#478684]/25 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="mb-2 text-xs font-bold text-[#12353B] dark:text-slate-300">
            Question Navigator
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sequence.map((q, idx) => {
              const hasAns = (answers[q.id] ?? []).length > 0;
              const flagged = flaggedIds.includes(q.id);
              const active = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold tabular-nums transition ${
                    active
                      ? "bg-[#245558] text-white"
                      : flagged
                        ? "border border-[#C79C5E] bg-[#F4DCAE]/50 text-[#12353B] dark:bg-amber-950/40 dark:text-[#F4DCAE]"
                        : hasAns
                          ? "bg-[#478684]/20 text-[#245558] dark:bg-[#478684]/30 dark:text-[#F4DCAE]"
                          : "border border-slate-200 text-slate-600 hover:bg-[#FBF9F4] dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
