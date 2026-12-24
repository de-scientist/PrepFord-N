"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { BackendExamSummary } from "@/lib/learner/backendAssessments";
import type { FrontendAssessmentAttempt, PathwaySlug } from "@/lib/frontend-data/types";
import { EmptyState } from "@/components/ui/state-views";
import { useExamAccessGuard } from "@/components/common/dashboards/modals/useExamAccessGuard";
import { FreeAccessBanner } from "@/components/assessments/FreeAccessStatusBanner";
import { PrepFordAssessmentCard } from "@/components/assessments/PrepFordAssessmentCard";
import type { AssessmentKind, CanonicalAssessmentMode } from "@/lib/learner/assessmentModes";

export function BackendAssessmentCatalog({
  pathwaySlug,
  pathwayLabel,
  modeLabel,
  launchMode,
  assessmentKind = "generic",
  exams,
  attempts = [],
}: {
  pathwaySlug: PathwaySlug;
  pathwayLabel: string;
  modeLabel: string;
  launchMode: "Exam" | "Practice" | "Tutor";
  assessmentKind?: AssessmentKind;
  exams: BackendExamSummary[];
  attempts?: FrontendAssessmentAttempt[];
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

  const attemptByTitle = useMemo(() => {
    const map = new Map<string, FrontendAssessmentAttempt>();
    for (const a of attempts) {
      const key = a.title.trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, a);
      }
    }
    return map;
  }, [attempts]);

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

  const defaultMode: CanonicalAssessmentMode =
    launchMode === "Exam" ? "Exam" : "Tutor";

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
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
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
            const matchedAttempt = attemptByTitle.get(exam.title.trim().toLowerCase());
            return (
              <PrepFordAssessmentCard
                key={exam.guidId}
                id={exam.guidId}
                title={exam.title}
                description={exam.description}
                kind={assessmentKind}
                typeLabel={exam.type}
                isPaid={isPaid}
                questionsCount={exam.questionsCount}
                durationMinutes={exam.durationMinutes}
                hasCompletedAttempt={Boolean(matchedAttempt)}
                attemptSummary={
                  matchedAttempt
                    ? `Last attempt: ${matchedAttempt.scorePercent}% (${matchedAttempt.correctCount}/${matchedAttempt.totalQuestions})`
                    : null
                }
                defaultMode={defaultMode}
                onLaunch={(selectedMode) =>
                  guard(isPaid, () => {
                    router.push(
                      `/web/${pathwaySlug}/vista/exam/generic?mode=${encodeURIComponent(
                        selectedMode
                      )}&identifier=${encodeURIComponent(exam.guidId)}`
                    );
                  })
                }
              />
            );
          })}
        </div>
      )}
    </>
  );
}
