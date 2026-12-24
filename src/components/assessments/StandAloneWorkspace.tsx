"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, Play, Target } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type {
  ExamDeliveryMode,
  FrontendAssessmentAttempt,
  FrontendQuestion,
  FrontendSubject,
  PathwaySlug,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";
import Link from "next/link";
import { FrontendExamRunner } from "./FrontendExamRunner";
import { BackendAssessmentCatalog } from "./BackendAssessmentCatalog";
import { fetchBackendPathwayExams, type BackendExamSummary } from "@/lib/learner/backendAssessments";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";

export function StandAloneWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const ai = useOptionalPrepFordAi();
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<FrontendQuestion[]>([]);
  const [backendExams, setBackendExams] = useState<BackendExamSummary[] | null>(null);
  const [subjects, setSubjects] = useState<FrontendSubject[]>([]);
  const [history, setHistory] = useState<FrontendAssessmentAttempt[]>([]);

  const [clientNeedFilter, setClientNeedFilter] = useState(
    searchParams.get("clientNeed") ?? "ALL"
  );
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [deliveryMode, setDeliveryMode] = useState<ExamDeliveryMode>("tutor");
  const [itemCount, setItemCount] = useState<number>(6);
  const [activeSession, setActiveSession] = useState(false);

  useEffect(() => {
    if (!ai) return;
    ai.setPageContext({
      route: `/dashboards/${pathwaySlug}/vista/assessment/standalone`,
      pageType: "assessment",
      pathway,
      assessment: {
        mode: "standalone",
        deliveryMode,
        submitted: !activeSession,
        clientNeedCode: clientNeedFilter !== "ALL" ? clientNeedFilter : undefined,
      },
    });
  }, [ai, pathwaySlug, pathway, deliveryMode, activeSession, clientNeedFilter]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setProviderError(null);
    try {
      const svc = getFrontendDataService();
      if (svc.isSimulated) {
        const [q, s, h] = await Promise.all([
          svc.listQuestions(pathway),
          svc.listSubjects(pathway),
          svc.listAttempts(pathway, "standalone"),
        ]);
        setQuestions(q);
        setBackendExams(null);
        setSubjects(s);
        setHistory(h);
      } else {
        const [exams, s, h] = await Promise.all([
          fetchBackendPathwayExams(pathway),
          svc.listSubjects(pathway),
          svc.listAttempts(pathway, "standalone"),
        ]);
        setBackendExams(exams);
        setQuestions([]);
        setSubjects(s);
        setHistory(h);
      }
    } catch (err) {
      setProviderError(
        err instanceof Error
          ? err.message
          : "Live assessment provider is currently unavailable."
      );
    } finally {
      setLoading(false);
    }
  }, [pathway]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredPool = useMemo(() => {
    return questions.filter((q) => {
      if (clientNeedFilter !== "ALL" && q.clientNeedCode !== clientNeedFilter) return false;
      if (subjectFilter !== "ALL" && q.subjectId !== subjectFilter) return false;
      return true;
    });
  }, [questions, clientNeedFilter, subjectFilter]);

  const handleComplete = async (attempt: FrontendAssessmentAttempt) => {
    await getFrontendDataService().recordAttempt(attempt);
    const updated = await getFrontendDataService().listAttempts(pathway, "standalone");
    setHistory(updated);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={4} />
      </div>
    );
  }

  if (providerError) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6">
        <ErrorState
          title="Live StandAlone Assessment Provider Unavailable"
          description={`${providerError} Simulated development questions are disabled in production to preserve assessment integrity.`}
          onRetry={loadData}
        />
        <div className="text-center">
          <Link
            href={`/dashboards/${pathwaySlug}/vista/assessment/exams/distinct/overview`}
            className="inline-flex items-center rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42]"
          >
            Go to Live {profile.displayName} Exams
          </Link>
        </div>
      </div>
    );
  }

  if (backendExams !== null) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {profile.displayName} StandAlone Practice
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Backend-authoritative practice examinations for {profile.displayName}
              {subjects.length > 0 ? ` across ${subjects.length} subjects` : ""}.
            </p>
          </div>
          <Link
            href={`/dashboards/${pathwaySlug}/vista/assessment/exams/distinct/overview`}
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            All {profile.displayName} Exams
          </Link>
        </header>

        <BackendAssessmentCatalog
          pathwaySlug={pathwaySlug}
          pathwayLabel={profile.displayName}
          modeLabel="Practice"
          launchMode="Tutor"
          assessmentKind="standalone"
          exams={backendExams}
          attempts={history}
        />

        {history.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent {profile.displayName} Practice Attempts
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {history.slice(0, 8).map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{a.title}</p>
                    <p className="text-slate-500">
                      {new Date(a.completedAt).toLocaleDateString()} · {a.correctCount}/{a.totalQuestions} correct
                    </p>
                  </div>
                  <span className="font-bold text-[#0A6265] dark:text-teal-400">
                    {a.scorePercent}%
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title="StandAlone Assessment Mode (Dev Mode)"
        description="Distinct from CAT and RAT: freely navigate questions, filter by Subject or Client Need, switch between Tutor Mode and Assessment Mode, and practice exact-count SATA items."
      />

      {activeSession ? (
        <FrontendExamRunner
          pathway={pathway}
          mode="standalone"
          deliveryMode={deliveryMode}
          title={`StandAlone ${deliveryMode === "tutor" ? "Tutor" : "Exam"} Drill (${
            clientNeedFilter === "ALL" ? profile.shortLabel : clientNeedFilter
          })`}
          questionPool={filteredPool}
          targetCount={itemCount}
          onComplete={handleComplete}
          onExit={() => setActiveSession(false)}
        />
      ) : (
        <>
          <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Target className="h-3.5 w-3.5" />
              {profile.displayName} StandAlone Question Bank
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Custom Subject & Client Need Practice
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Unlike forward-only CAT or fixed-blueprint RAT, StandAlone mode lets you jump between
              items, flag questions for review, and choose instant Tutor rationales or timed
              Assessment Mode.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Mode
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(["tutor", "assessment"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDeliveryMode(m)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold capitalize ${
                        deliveryMode === m
                          ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                          : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="sa-subject"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Subject
                </label>
                <select
                  id="sa-subject"
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="ALL">All {profile.shortLabel} Subjects</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sa-cn"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Client Need
                </label>
                <select
                  id="sa-cn"
                  value={clientNeedFilter}
                  onChange={(e) => setClientNeedFilter(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="ALL">All 8 Client Needs</option>
                  {profile.clientNeeds.map((cn) => (
                    <option key={cn.code} value={cn.code}>
                      {cn.code} — {cn.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sa-count"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Question Count
                </label>
                <input
                  id="sa-count"
                  type="number"
                  min={1}
                  max={Math.max(1, filteredPool.length)}
                  value={Math.min(itemCount, Math.max(1, filteredPool.length))}
                  onChange={(e) => setItemCount(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <BookOpen className="h-4 w-4 text-emerald-600" />
                {filteredPool.length} matching questions in current bank
              </span>
              <button
                type="button"
                disabled={filteredPool.length === 0}
                onClick={() => setActiveSession(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                Launch StandAlone Drill
              </button>
            </div>
          </header>

          {/* StandAlone History */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              StandAlone History ({history.length})
            </h2>
            {history.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No StandAlone drills completed yet. Launch one above to build your mastery log.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {history.map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{att.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {new Date(att.completedAt).toLocaleDateString()} ·{" "}
                        {att.deliveryMode.toUpperCase()} · {att.correctCount}/{att.totalQuestions}{" "}
                        correct
                      </p>
                    </div>
                    <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                      {att.scorePercent}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
