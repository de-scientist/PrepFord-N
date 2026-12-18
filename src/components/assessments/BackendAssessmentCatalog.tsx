"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, FileQuestion, Lock, Play, Sparkles } from "lucide-react";
import type { BackendExamSummary } from "@/lib/learner/backendAssessments";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import { EmptyState } from "@/components/ui/state-views";
import { useExamAccessGuard } from "@/components/common/dashboards/modals/useExamAccessGuard";

export function BackendAssessmentCatalog({
  pathwaySlug,
  pathwayLabel,
  modeLabel,
  launchMode,
  exams,
}: {
  pathwaySlug: PathwaySlug;
  pathwayLabel: string;
  modeLabel: string;
  launchMode: "Exam" | "Practice" | "Tutor";
  exams: BackendExamSummary[];
}) {
  const router = useRouter();
  const { guard, modal: accessModal } = useExamAccessGuard(pathwaySlug, pathwayLabel);

  if (exams.length === 0) {
    return (
      <EmptyState
        title={`No ${modeLabel} Assessments Provisioned Yet`}
        description={`No backend-provisioned ${modeLabel} exams were returned for ${pathwayLabel}. Browse the full Strata Exams catalog to launch an available exam.`}
        action={
          <Link
            href={`/dashboards/${pathwaySlug}/vista/assessment/exams/distinct/overview`}
            className="inline-flex items-center rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42]"
          >
            Browse {pathwayLabel} Exams
          </Link>
        }
      />
    );
  }

  return (
    <>
      {accessModal}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {exams.map((exam) => {
          const isPaid = exam.accessType !== "Free";
          return (
            <div
              key={exam.guidId}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-[#0A6265]/40 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isPaid
                        ? "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
                        : "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200"
                    }`}
                  >
                    {isPaid ? <Lock className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                    {isPaid ? "Subscribed" : "Free Access"}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {exam.type}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                  {exam.title}
                </h3>
                {exam.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                    {exam.description}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  {exam.questionsCount !== null && (
                    <span className="inline-flex items-center gap-1">
                      <FileQuestion className="h-3.5 w-3.5" />
                      {exam.questionsCount} Questions
                    </span>
                  )}
                  {exam.durationMinutes !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {exam.durationMinutes} min
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  guard(isPaid, () => {
                    router.push(
                      `/web/${pathwaySlug}/vista/exam/generic?mode=${encodeURIComponent(
                        launchMode
                      )}&identifier=${encodeURIComponent(exam.guidId)}`
                    );
                  })
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A6265] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#193B42] cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Launch {modeLabel}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
