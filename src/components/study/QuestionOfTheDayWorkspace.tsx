"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, HelpCircle, Sparkles, XCircle } from "lucide-react";
import { pathwayFromSlug } from "@/lib/frontend-data/service";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { selectQuestionOfTheDay } from "@/lib/learner/questionOfTheDay";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import { PrepFordPageHeader } from "@/components/learner/PrepFordDesignSystem";
import { cn } from "@/lib/utils/cn";

export function QuestionOfTheDayWorkspace({
  pathwaySlug,
}: {
  pathwaySlug: PathwaySlug;
}) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const base = `/dashboards/${pathwaySlug}`;

  const todayKey = new Date().toISOString().slice(0, 10);
  const question = selectQuestionOfTheDay(pathway, todayKey);
  const storageKey = `prepford:qotd:${pathway}:${todayKey}`;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { selectedId?: string; submitted?: boolean };
        if (parsed.selectedId) setSelectedId(parsed.selectedId);
        if (parsed.submitted) setSubmitted(true);
      }
    } catch {
      // Ignore storage read errors
    }
  }, [storageKey]);

  const handleSubmit = () => {
    if (!selectedId) return;
    setSubmitted(true);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ selectedId, submitted: true })
        );
      } catch {
        // Ignore storage write errors
      }
    }
  };

  const isCorrect = submitted && selectedId === question.correctOptionId;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <PrepFordPageHeader
        eyebrow={`${profile.shortLabel} Daily Challenge · ${todayKey}`}
        title="Question of the Day"
        description="One deterministic clinical reasoning item per day for your pathway. Select your answer before revealing the tutor rationale."
        breadcrumbs={[
          { label: "Dashboard", href: base },
          { label: "Study Library", href: `${base}/vista/study/hub` },
          { label: "Question of the Day" },
        ]}
      />

      <article className="rounded-3xl border border-[#D6E9E3] bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6E9E3]/70 px-3 py-1 text-xs font-bold text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {question.subjectLabel}
          </span>
          <span className="rounded-full bg-[#F1F6F4] px-2.5 py-0.5 text-[11px] font-bold text-[#193B42] dark:bg-slate-800 dark:text-slate-300">
            {question.clientNeedCode}
          </span>
        </div>

        <p className="mt-5 text-base font-semibold leading-relaxed text-[#193B42] dark:text-white">
          {question.stem}
        </p>

        <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Question of the day options">
          {question.options.map((opt) => {
            const isSelected = selectedId === opt.id;
            const isRightOption = submitted && opt.id === question.correctOptionId;
            const isWrongSelected = submitted && isSelected && opt.id !== question.correctOptionId;

            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={submitted}
                onClick={() => setSelectedId(opt.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm transition",
                  isRightOption
                    ? "border-emerald-500 bg-emerald-50/70 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-100"
                    : isWrongSelected
                      ? "border-rose-400 bg-rose-50/70 text-rose-950 dark:border-rose-600 dark:bg-rose-950/30 dark:text-rose-100"
                      : isSelected
                        ? "border-[#0A6265] bg-[#F1F6F4] text-[#193B42] ring-1 ring-[#0A6265] dark:border-teal-400 dark:bg-teal-950/40 dark:text-white"
                        : "border-slate-200 bg-white text-slate-800 hover:border-[#0A6265]/40 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                )}
              >
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                  {opt.label}
                </span>
                <span className="flex-1 leading-relaxed">{opt.text}</span>
                {isRightOption && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />}
                {isWrongSelected && <XCircle className="h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {!submitted ? (
          <div className="mt-6 flex items-center justify-end">
            <button
              type="button"
              disabled={!selectedId}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A6265] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#193B42] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              Submit Answer
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4 rounded-2xl border border-[#D6E9E3] bg-[#F1F6F4]/80 p-5 dark:border-teal-900/50 dark:bg-slate-800/70">
            <div className="flex items-center gap-2">
              {isCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-600" aria-hidden="true" />
              )}
              <h2 className="text-sm font-bold text-[#193B42] dark:text-white">
                {isCorrect ? "Correct Clinical Decision" : "Review Clinical Rationale"}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {question.rationale}
            </p>
            <div className="rounded-xl border border-[#C58B43]/30 bg-[#F5EDE2]/80 p-3.5 text-xs text-[#193B42] dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100">
              <span className="inline-flex items-center gap-1 font-bold text-[#8A5A1E] dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Clinical Takeaway:
              </span>{" "}
              {question.clinicalTakeaway}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href={`${base}/vista/assessment/standalone`}
                className="inline-flex items-center rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42]"
              >
                Continue with StandAlone Quiz
              </Link>
              <Link
                href={`${base}/vista/study/cheat-sheets`}
                className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#193B42] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                Review Cheat Sheets
              </Link>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
