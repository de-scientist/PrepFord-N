"use client";

import React, { useState } from "react";
import {
  BookOpenCheck,
  Clock,
  FileQuestion,
  GraduationCap,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  getSupportedModesForAssessment,
  type AssessmentKind,
  type CanonicalAssessmentMode,
} from "@/lib/learner/assessmentModes";
import { cn } from "@/lib/utils/cn";

export interface PrepFordAssessmentCardProps {
  id: string;
  title: string;
  description?: string | null;
  kind: AssessmentKind;
  typeLabel?: string;
  isPaid: boolean;
  questionsCount?: number | null;
  durationMinutes?: number | null;
  subjectLabel?: string | null;
  hasCompletedAttempt?: boolean;
  canResumeAttempt?: boolean;
  attemptSummary?: string | null;
  defaultMode?: CanonicalAssessmentMode;
  onLaunch: (mode: CanonicalAssessmentMode) => void;
}

const MODE_ICON: Record<CanonicalAssessmentMode, React.ComponentType<{ className?: string }>> = {
  Tutor: GraduationCap,
  Exam: ShieldCheck,
  Review: BookOpenCheck,
};

export function PrepFordAssessmentCard({
  id,
  title,
  description,
  kind,
  typeLabel,
  isPaid,
  questionsCount,
  durationMinutes,
  subjectLabel,
  hasCompletedAttempt = false,
  canResumeAttempt = false,
  attemptSummary,
  defaultMode,
  onLaunch,
}: PrepFordAssessmentCardProps) {
  const modeDescriptors = getSupportedModesForAssessment({
    kind,
    hasCompletedAttempt,
  });

  const initialMode =
    defaultMode && modeDescriptors.some((m) => m.mode === defaultMode && m.available)
      ? defaultMode
      : modeDescriptors.find((m) => m.available)?.mode ?? "Exam";

  const [selectedMode, setSelectedMode] = useState<CanonicalAssessmentMode>(initialMode);
  const activeDescriptor =
    modeDescriptors.find((m) => m.mode === selectedMode) ?? modeDescriptors[0];

  const ctaLabel =
    selectedMode === "Review"
      ? "Review Attempt"
      : canResumeAttempt
        ? `Resume (${selectedMode} Mode)`
        : `Start ${selectedMode} Mode`;

  return (
    <article
      data-assessment-card={id}
      className="flex flex-col justify-between rounded-2xl border border-[#D6E9E3] bg-white p-5 shadow-2xs transition hover:border-[#0A6265]/50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500/40"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
              isPaid
                ? "bg-[#F5EDE2] text-[#8A5A1E] dark:bg-amber-900/40 dark:text-amber-200"
                : "bg-[#D6E9E3] text-[#0A6265] dark:bg-emerald-950/50 dark:text-emerald-200"
            )}
          >
            {isPaid ? <Lock className="h-3 w-3" aria-hidden="true" /> : <Sparkles className="h-3 w-3" aria-hidden="true" />}
            {isPaid ? "Subscribed" : "Free Access"}
          </span>
          <div className="flex items-center gap-1.5">
            {subjectLabel && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {subjectLabel}
              </span>
            )}
            {typeLabel && (
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {typeLabel}
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-3 text-base font-bold text-[#193B42] dark:text-white">{title}</h3>
        {description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {description}
          </p>
        )}

        {(questionsCount !== null && questionsCount !== undefined) ||
        (durationMinutes !== null && durationMinutes !== undefined) ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            {typeof questionsCount === "number" && questionsCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <FileQuestion className="h-3.5 w-3.5 text-[#0A6265] dark:text-teal-400" aria-hidden="true" />
                {questionsCount} Questions
              </span>
            )}
            {typeof durationMinutes === "number" && durationMinutes > 0 && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#0A6265] dark:text-teal-400" aria-hidden="true" />
                {durationMinutes} min
              </span>
            )}
          </div>
        ) : null}

        {attemptSummary && (
          <p className="mt-2.5 rounded-xl bg-[#F1F6F4] px-3 py-1.5 text-[11px] font-semibold text-[#193B42] dark:bg-slate-800 dark:text-teal-200">
            {attemptSummary}
          </p>
        )}

        <div className="mt-4 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Delivery Mode
          </p>
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={`Select mode for ${title}`}>
            {modeDescriptors.map((descriptor) => {
              const Icon = MODE_ICON[descriptor.mode];
              const isSelected = selectedMode === descriptor.mode;
              return (
                <button
                  key={descriptor.mode}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={!descriptor.available}
                  title={descriptor.unavailableReason ?? descriptor.shortDescription}
                  onClick={() => {
                    if (descriptor.available) {
                      setSelectedMode(descriptor.mode);
                    }
                  }}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A6265]",
                    isSelected
                      ? "border-[#0A6265] bg-[#0A6265] text-white dark:border-teal-500 dark:bg-teal-600"
                      : descriptor.available
                        ? "border-slate-200 bg-[#F1F6F4]/70 text-[#193B42] hover:border-[#0A6265]/40 hover:bg-[#D6E9E3]/60 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400 opacity-70 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600"
                  )}
                >
                  <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{descriptor.mode}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            {activeDescriptor.unavailableReason ?? activeDescriptor.shortDescription}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onLaunch(selectedMode)}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A6265] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#193B42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A6265] focus-visible:ring-offset-2 cursor-pointer"
      >
        {canResumeAttempt && selectedMode !== "Review" ? (
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {ctaLabel}
      </button>
    </article>
  );
}
