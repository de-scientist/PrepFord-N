"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Award, CheckCircle2, Clock, FlaskConical, Play } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type {
  FrontendAssessmentAttempt,
  FrontendQuestion,
  PathwaySlug,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";
import Link from "next/link";
import { FrontendExamRunner } from "./FrontendExamRunner";
import { BackendAssessmentCatalog } from "./BackendAssessmentCatalog";
import { fetchBackendPathwayExams, type BackendExamSummary } from "@/lib/learner/backendAssessments";

const READINESS_TIERS = [
  {
    tier: "Very High",
    range: "75% – 100%",
    guidance: "Consistent clinical judgment above target benchmark. Maintain light review.",
    badge: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  },
  {
    tier: "High",
    range: "65% – 74%",
    guidance: "Strong foundational readiness. Target any Client Need below 70%.",
    badge: "bg-teal-100 text-teal-900 dark:bg-teal-900/40 dark:text-teal-200",
  },
  {
    tier: "Borderline",
    range: "55% – 64%",
    guidance: "Developing competence. Prioritize StandAlone Tutor Mode drills & Study Guides.",
    badge: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  },
  {
    tier: "Low",
    range: "0% – 54%",
    guidance: "Foundational remediation recommended before scheduling licensure exam.",
    badge: "bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-200",
  },
];

export function RatWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];

  const [loading, setLoading] = useState(true);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<FrontendQuestion[]>([]);
  const [backendExams, setBackendExams] = useState<BackendExamSummary[] | null>(null);
  const [history, setHistory] = useState<FrontendAssessmentAttempt[]>([]);
  const [itemCount, setItemCount] = useState<number>(6);
  const [activeSession, setActiveSession] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setProviderError(null);
    try {
      const svc = getFrontendDataService();
      if (svc.isSimulated) {
        const [q, h] = await Promise.all([
          svc.listQuestions(pathway),
          svc.listAttempts(pathway, "rat"),
        ]);
        setQuestions(q);
        setBackendExams(null);
        setHistory(h);
      } else {
        const [exams, h] = await Promise.all([
          fetchBackendPathwayExams(pathway),
          svc.listAttempts(pathway, "rat"),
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

  const handleComplete = async (attempt: FrontendAssessmentAttempt) => {
    await getFrontendDataService().recordAttempt(attempt);
    const updated = await getFrontendDataService().listAttempts(pathway, "rat");
    setHistory(updated);
  };

  if (loading) {
    if (backendExams !== null) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {profile.displayName} Readiness Assessment (RAT)
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Backend-authoritative readiness examinations for {profile.displayName}.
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
          modeLabel="RAT"
          launchMode="Exam"
          exams={backendExams}
        />

        {history.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent {profile.displayName} RAT Attempts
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
              {profile.displayName} Readiness Assessment (RAT)
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Backend-authoritative readiness examinations for {profile.displayName}.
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
          modeLabel="RAT"
          launchMode="Exam"
          exams={backendExams}
        />

        {history.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent {profile.displayName} RAT Attempts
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
          title="Live RAT Assessment Provider Unavailable"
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
              {profile.displayName} Readiness Assessment (RAT)
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Backend-authoritative readiness examinations for {profile.displayName}.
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
          modeLabel="RAT"
          launchMode="Exam"
          exams={backendExams}
        />

        {history.length > 0 && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent {profile.displayName} RAT Attempts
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
        title="Readiness Assessment Test (RAT) — Simulated Scoring (Dev Mode)"
        description="Preserves PREform's exact 4-tier non-overlapping readiness scale. Simulated outcomes are for frontend demonstration only and do not represent official clinical licensure readiness."
      />

      {activeSession ? (
        <FrontendExamRunner
          pathway={pathway}
          mode="rat"
          deliveryMode="assessment"
          title={`${profile.displayName} Readiness Assessment Test (RAT)`}
          questionPool={questions}
          targetCount={itemCount}
          onComplete={handleComplete}
          onExit={() => setActiveSession(false)}
        />
      ) : (
        <>
          <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
              <Award className="h-3.5 w-3.5" />
              {profile.displayName} Readiness Assessment Test (RAT)
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Timed Readiness Evaluation
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              RAT runs strictly in Assessment Mode (rationales revealed only after submission) to
              simulate real exam pacing and generate a 4-tier readiness profile across Client Needs.
            </p>

            {/* 4-Tier Readiness Criteria */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {READINESS_TIERS.map((t) => (
                <div
                  key={t.tier}
                  className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${t.badge}`}>
                      {t.tier}
                    </span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {t.range}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{t.guidance}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor="rat-count"
                  className="text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  RAT Length:
                </label>
                <select
                  id="rat-count"
                  value={itemCount}
                  onChange={(e) => setItemCount(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {[5, 6, 65, 85, 100, 150].map((n) => (
                    <option key={n} value={n}>
                      {n} Questions {n > questions.length ? `(uses ${questions.length} dev items)` : ""}
                    </option>
                  ))}
                </select>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  Timed Assessment Mode
                </span>
              </div>

              <button
                type="button"
                onClick={() => setActiveSession(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#142B4A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1e3d68] dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <Play className="h-4 w-4" />
                Begin Timed RAT
              </button>
            </div>
          </header>

          {/* RAT History */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Previous RAT Attempts ({history.length})
            </h2>
            <div className="mt-3 space-y-2.5">
              {history.map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-teal-600" />
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{att.title}</p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                        <FlaskConical className="h-3 w-3" />
                        Simulated
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {new Date(att.completedAt).toLocaleDateString()} · {att.correctCount}/
                      {att.totalQuestions} correct
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-teal-700 dark:text-teal-400">
                      {att.scorePercent}%
                    </span>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Tier: {att.readinessTier ?? "—"}
                    </p>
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
