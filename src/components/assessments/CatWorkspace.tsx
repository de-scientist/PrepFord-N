"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Activity, CheckCircle2, FlaskConical, Play, ShieldAlert } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type {
  ExamDeliveryMode,
  FrontendAssessmentAttempt,
  FrontendQuestion,
  PathwaySlug,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";
import Link from "next/link";
import { FrontendExamRunner } from "./FrontendExamRunner";
import { BackendAssessmentCatalog } from "./BackendAssessmentCatalog";
import { fetchBackendPathwayExams, type BackendExamSummary } from "@/lib/learner/backendAssessments";

export function CatWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const searchParams = useSearchParams();
  const initialClientNeed = searchParams.get("clientNeed") ?? "ALL";

  const [loading, setLoading] = useState(true);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<FrontendQuestion[]>([]);
  const [backendExams, setBackendExams] = useState<BackendExamSummary[] | null>(null);
  const [history, setHistory] = useState<FrontendAssessmentAttempt[]>([]);
  const [clientNeedFilter, setClientNeedFilter] = useState(initialClientNeed);
  const [deliveryMode, setDeliveryMode] = useState<ExamDeliveryMode>("tutor");
  const [itemCount, setItemCount] = useState<number>(5);
  const [activeSession, setActiveSession] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setProviderError(null);
    try {
      const svc = getFrontendDataService();
      if (svc.isSimulated) {
        const [q, h] = await Promise.all([
          svc.listQuestions(pathway),
          svc.listAttempts(pathway, "cat"),
        ]);
        setQuestions(q);
        setBackendExams(null);
        setHistory(h);
      } else {
        const [exams, h] = await Promise.all([
          fetchBackendPathwayExams(pathway),
          svc.listAttempts(pathway, "cat"),
        ]);
        setBackendExams(exams);
        setQuestions([]);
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

  const filteredPool =
    clientNeedFilter === "ALL"
      ? questions
      : questions.filter((q) => q.clientNeedCode === clientNeedFilter);

  const handleComplete = async (attempt: FrontendAssessmentAttempt) => {
    await getFrontendDataService().recordAttempt(attempt);
    const updated = await getFrontendDataService().listAttempts(pathway, "cat");
    setHistory(updated);
  };

  if (loading) {
    if (backendExams !== null) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {profile.displayName} CAT Assessments
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Backend-authoritative adaptive and full-length examinations for {profile.displayName}.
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
          modeLabel="CAT"
          launchMode="Exam"
          exams={backendExams}
        />

        {history.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent {profile.displayName} CAT Attempts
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
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={4} />
      </div>
    );
  }

  if (providerError) {
    if (backendExams !== null) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {profile.displayName} CAT Assessments
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Backend-authoritative adaptive and full-length examinations for {profile.displayName}.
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
          modeLabel="CAT"
          launchMode="Exam"
          exams={backendExams}
        />

        {history.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent {profile.displayName} CAT Attempts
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
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6">
        <ErrorState
          title="Live CAT Assessment Provider Unavailable"
          description={`${providerError} Simulated development questions are disabled in production to preserve assessment integrity.`}
          onRetry={loadData}
        />
        <div className="text-center">
          <Link
            href={`/dashboards/${pathwaySlug}/vista/assessment/exams/distinct/overview`}
            className="inline-flex items-center rounded-xl bg-[#142B4A] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600"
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
              {profile.displayName} CAT Assessments
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Backend-authoritative adaptive and full-length examinations for {profile.displayName}.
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
          modeLabel="CAT"
          launchMode="Exam"
          exams={backendExams}
        />

        {history.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent {profile.displayName} CAT Attempts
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
        title="Simulated CAT Engine (Development Mode)"
        description="This frontend simulates adaptive difficulty stepping (Easy -> Moderate -> Hard) using local development fixtures. It is NOT a live psychometric IRT engine."
      />

      {activeSession ? (
        <FrontendExamRunner
          pathway={pathway}
          mode="cat"
          deliveryMode={deliveryMode}
          title={`${profile.displayName} Simulated ${deliveryMode === "tutor" ? "Tutored " : ""}CAT`}
          questionPool={filteredPool}
          targetCount={itemCount}
          onComplete={handleComplete}
          onExit={() => setActiveSession(false)}
        />
      ) : (
        <>
          <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
              <Activity className="h-3.5 w-3.5" />
              {profile.displayName} Computer Adaptive Testing (CAT)
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Tutored & Timed CAT Simulation
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Experience forward-only adaptive item sequencing where correct responses step toward
              higher difficulty bands and missed items recalibrate downward.
            </p>

            {/* Eligibility & Notice */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300" />
              <div>
                <p className="font-bold">CAT Methodology & Simulation Notice</p>
                <p className="mt-0.5">
                  On the real NCLEX, Computer Adaptive Testing uses Item Response Theory (IRT) with
                  85–150 items. In Phase K frontend mode, this runner faithfully reproduces the
                  forward-only UI, difficulty-band transitions, timer, scratchpad, and post-exam
                  analytics against local fixtures ({filteredPool.length} items available in current filter).
                </p>
              </div>
            </div>

            {/* Configuration Grid */}
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Delivery Mode
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(["tutor", "assessment"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDeliveryMode(m)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold capitalize ${
                        deliveryMode === m
                          ? "border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/50 dark:text-teal-200"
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
                  htmlFor="cat-item-count"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Target Item Count
                </label>
                <select
                  id="cat-item-count"
                  value={itemCount}
                  onChange={(e) => setItemCount(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {[3, 5, 8, 20, 40, 65, 85].map((n) => (
                    <option key={n} value={n}>
                      {n} Questions {n > filteredPool.length ? `(uses ${filteredPool.length} dev items)` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="cat-client-need"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Client Need Focus
                </label>
                <select
                  id="cat-client-need"
                  value={clientNeedFilter}
                  onChange={(e) => setClientNeedFilter(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="ALL">All {profile.shortLabel} Client Needs</option>
                  {profile.clientNeeds.map((cn) => (
                    <option key={cn.code} value={cn.code}>
                      {cn.code} — {cn.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Ready: {filteredPool.length} pathway-scoped questions available</span>
              </div>
              <button
                type="button"
                disabled={filteredPool.length === 0}
                onClick={() => setActiveSession(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#142B4A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1e3d68] disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <Play className="h-4 w-4" />
                Start Simulated CAT
              </button>
            </div>
          </header>

          {/* Historical CAT Attempts */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              CAT History ({history.length})
            </h2>
            <div className="mt-3 space-y-2.5">
              {history.map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{att.title}</p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                        <FlaskConical className="h-3 w-3" />
                        Simulated
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {new Date(att.completedAt).toLocaleDateString()} · {att.correctCount}/
                      {att.totalQuestions} correct · {att.stoppingReason}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-teal-700 dark:text-teal-400">
                      {att.scorePercent}%
                    </span>
                    {att.readinessTier && (
                      <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        {att.readinessTier}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
