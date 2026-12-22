"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, FileQuestion, Lock, Play, Search, Sparkles } from "lucide-react";
import type { BackendExamSummary } from "@/lib/learner/backendAssessments";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import { EmptyState } from "@/components/ui/state-views";
import { useExamAccessGuard } from "@/components/common/dashboards/modals/useExamAccessGuard";
import { FreeAccessBanner } from "@/components/assessments/FreeAccessStatusBanner";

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
  const {
    guard,
    modal: accessModal,
    hasActiveSubscription,
    subscriptionLoading,
    freeAllowance,
  } = useExamAccessGuard(pathwaySlug, pathwayLabel);
  const [searchQuery, setSearchQuery] = useState("");
  const [accessFilter, setAccessFilter] = useState<"all" | "free" | "paid">("all");

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exams.filter((exam) => {
      const isPaid = exam.accessType !== "Free";
      if (accessFilter === "free" && isPaid) return false;
      if (accessFilter === "paid" && !isPaid) return false;
      if (!q) return true;
      return (
        exam.title.toLowerCase().includes(q) ||
        exam.description.toLowerCase().includes(q) ||
        exam.type.toLowerCase().includes(q)
      );
    });
  }, [exams, searchQuery, accessFilter]);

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
      {!subscriptionLoading && !hasActiveSubscription && (
        <FreeAccessBanner
          pathwaySlug={pathwaySlug}
          pathwayLabel={pathwayLabel}
          visibleQuestions={freeAllowance.remaining}
          totalExamQuestions={freeAllowance.limit}
          remainingQuestions={freeAllowance.remaining}
          usedQuestions={freeAllowance.used}
        />
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D6E9E3] bg-[#F1F6F4]/70 p-3 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${exams.length} ${pathwayLabel} ${modeLabel} exams...`}
            aria-label={`Search ${pathwayLabel} ${modeLabel} exams`}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A6265] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: "All" },
              { id: "free", label: "Free" },
              { id: "paid", label: "Subscribed" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAccessFilter(opt.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                accessFilter === opt.id
                  ? "bg-[#0A6265] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {filteredExams.length} of {exams.length}
          </span>
        </div>
      </div>

      {filteredExams.length === 0 ? (
        <EmptyState
          title="No Matching Examinations"
          description="Try clearing your search query or switching the access filter."
        />
      ) : (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredExams.map((exam) => {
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
      )}
    </>
  );
}
