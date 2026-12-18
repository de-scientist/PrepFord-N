"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Award,
  BarChart3,
  CheckCircle2,
  GitCompare,
  Search,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type {
  AssessmentMode,
  FrontendAssessmentAttempt,
  FrontendQuestion,
  PathwaySlug,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, EmptyState, LoadingCardSkeleton } from "@/components/ui/state-views";
import {
  ClientNeedsBarChart,
  KpiCard,
  PerformanceTrendAreaChart,
  ScoreDistributionChart,
} from "@/components/analytics/AnalyticsCharts";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";

export function PerformanceIntelligenceWorkspace({
  pathwaySlug,
}: {
  pathwaySlug: PathwaySlug;
}) {
  const ai = useOptionalPrepFordAi();
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];

  const [loading, setLoading] = useState(true);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<FrontendAssessmentAttempt[]>([]);
  const [questions, setQuestions] = useState<FrontendQuestion[]>([]);
  const [modeFilter, setModeFilter] = useState<"all" | AssessmentMode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyIncorrect, setOnlyIncorrect] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const svc = getFrontendDataService();
    const attemptsPromise = svc.listAttempts(pathway);
    const questionsPromise = svc.isSimulated
      ? svc.listQuestions(pathway)
      : Promise.resolve([] as FrontendQuestion[]);
    Promise.all([attemptsPromise, questionsPromise])
      .then(([a, q]) => {
        if (!active) return;
        setAttempts(a);
        setQuestions(q);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setProviderError(
          err instanceof Error
            ? err.message
            : "Live assessment provider is currently unavailable."
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pathway]);

  useEffect(() => {
    if (!ai || loading) return;
    const avgScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + a.scorePercent, 0) / attempts.length)
        : null;
    ai.setPageContext({
      route: `/dashboards/${pathwaySlug}/vista/performance`,
      pageType: "performance",
      pathway,
      performance: {
        averageScore: avgScore,
        totalAttempts: attempts.length,
      },
    });
  }, [ai, loading, pathwaySlug, pathway, attempts]);

  const filteredAttempts = useMemo(() => {
    return attempts.filter((a) => modeFilter === "all" || a.mode === modeFilter);
  }, [attempts, modeFilter]);

  const analytics = useMemo(() => {
    const avgScore =
      filteredAttempts.length > 0
        ? Math.round(
            filteredAttempts.reduce((s, a) => s + a.scorePercent, 0) / filteredAttempts.length
          )
        : null;
    const totalAnswered = filteredAttempts.reduce((s, a) => s + a.totalQuestions, 0);
    const totalCorrect = filteredAttempts.reduce((s, a) => s + a.correctCount, 0);

    const trendData = [...filteredAttempts].reverse().map((a, idx) => ({
      label: `#${idx + 1} ${a.mode.toUpperCase()}`,
      score: a.scorePercent,
      mode: a.mode,
    }));

    const distribution = [
      { name: "Very High (>=75%)", value: filteredAttempts.filter((a) => a.scorePercent >= 75).length },
      { name: "High (65-74%)", value: filteredAttempts.filter((a) => a.scorePercent >= 65 && a.scorePercent < 75).length },
      { name: "Borderline (55-64%)", value: filteredAttempts.filter((a) => a.scorePercent >= 55 && a.scorePercent < 65).length },
      { name: "Low (<55%)", value: filteredAttempts.filter((a) => a.scorePercent < 55).length },
    ];

    const cnMap = new Map<string, { correct: number; total: number }>();
    for (const a of filteredAttempts) {
      for (const s of a.clientNeedBreakdown) {
        const cur = cnMap.get(s.code) ?? { correct: 0, total: 0 };
        cur.correct += s.correct;
        cur.total += s.total;
        cnMap.set(s.code, cur);
      }
    }

    const clientNeeds = profile.clientNeeds.map((cn) => {
      const c = cnMap.get(cn.code);
      return {
        code: cn.code,
        name: cn.name,
        score: c && c.total > 0 ? Math.round((c.correct / c.total) * 100) : null,
      };
    });

    // Build question review rows from attempts
    const qMap = new Map(questions.map((q) => [q.id, q]));
    const reviewRows: {
      attemptTitle: string;
      questionId: string;
      stem: string;
      clientNeedCode: string;
      difficulty: string;
      correct: boolean;
    }[] = [];

    for (const a of filteredAttempts) {
      for (const qid of a.questionIds) {
        const q = qMap.get(qid);
        if (!q) continue;
        const sel = a.answersByQuestionId[qid] ?? [];
        const ok =
          sel.length === q.correctOptionIds.length &&
          [...sel].sort().every((v, i) => v === [...q.correctOptionIds].sort()[i]);
        reviewRows.push({
          attemptTitle: a.title,
          questionId: q.id,
          stem: q.stem,
          clientNeedCode: q.clientNeedCode,
          difficulty: q.difficulty,
          correct: ok,
        });
      }
    }

    return { avgScore, totalAnswered, totalCorrect, trendData, distribution, clientNeeds, reviewRows };
  }, [filteredAttempts, profile.clientNeeds, questions]);

  const visibleReviewRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analytics.reviewRows.filter((row) => {
      if (onlyIncorrect && row.correct) return false;
      if (
        q &&
        !row.stem.toLowerCase().includes(q) &&
        !row.clientNeedCode.toLowerCase().includes(q) &&
        !row.attemptTitle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [analytics.reviewRows, onlyIncorrect, searchQuery]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedAttempts = attempts.filter((a) => compareIds.includes(a.id));

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {providerError && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {providerError}
        </div>
      )}
      <DevSimulationBanner
        title={`${profile.displayName} Performance Intelligence (Local Preview)`}
        description="Analytics reflect local development preview data."
      />

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            <BarChart3 className="h-3.5 w-3.5" />
            Performance Intelligence
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {profile.displayName} Analytics & Question Review
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["all", "cat", "rat", "standalone"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold uppercase transition ${
                modeFilter === m
                  ? "bg-[#142B4A] text-white dark:bg-teal-600"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {m === "all" ? "All Modes" : m}
            </button>
          ))}
        </div>
      </header>

      {/* KPI Summary */}
      <section className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="Mean Score"
          value={analytics.avgScore !== null ? `${analytics.avgScore}%` : "—"}
          subtext={`Across ${filteredAttempts.length} attempt(s)`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="teal"
        />
        <KpiCard
          label="Total Items Answered"
          value={analytics.totalAnswered}
          subtext={`${analytics.totalCorrect} answered correctly`}
          icon={<Award className="h-5 w-5" />}
          tone="navy"
        />
        <KpiCard
          label="Accuracy Ratio"
          value={
            analytics.totalAnswered > 0
              ? `${Math.round((analytics.totalCorrect / analytics.totalAnswered) * 100)}%`
              : "—"
          }
          subtext="Simulated item-level accuracy"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
      </section>

      {/* Charts */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
            Longitudinal Score Trend
          </h2>
          <PerformanceTrendAreaChart data={analytics.trendData} />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
            Tier Distribution
          </h2>
          <ScoreDistributionChart data={analytics.distribution} />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
          Client Needs Mastery Breakdown
        </h2>
        <ClientNeedsBarChart data={analytics.clientNeeds} />
      </section>

      {/* Attempt Comparison */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Attempt Comparison
            </h2>
            <p className="text-xs text-slate-500">
              Select up to 2 attempts below to compare score, duration, and mode side-by-side.
            </p>
          </div>
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              Clear selection
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {filteredAttempts.map((a) => {
            const active = compareIds.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => toggleCompare(a.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/50 dark:text-teal-200"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                <GitCompare className="h-3.5 w-3.5" />
                {a.title} ({a.scorePercent}%)
              </button>
            );
          })}
        </div>

        {comparedAttempts.length === 2 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {comparedAttempts.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 dark:border-teal-900 dark:bg-teal-950/20"
              >
                <p className="text-xs font-bold uppercase text-teal-700 dark:text-teal-400">
                  {a.mode} · {a.deliveryMode}
                </p>
                <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{a.title}</h3>
                <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {a.scorePercent}%
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {a.correctCount}/{a.totalQuestions} correct · {Math.round(a.durationSeconds / 60)} min
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Searchable Question Review Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Question Review Log ({visibleReviewRows.length})
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stems or domain..."
                className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={onlyIncorrect}
                onChange={(e) => setOnlyIncorrect(e.target.checked)}
                className="h-4 w-4 rounded accent-teal-600"
              />
              Incorrect only
            </label>
          </div>
        </div>

        {visibleReviewRows.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No matching question records"
              description="Adjust your search filter or complete a new assessment to populate the review table."
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2.5 pr-3 font-bold">Domain</th>
                  <th className="py-2.5 pr-3 font-bold">Question Stem</th>
                  <th className="py-2.5 pr-3 font-bold">Attempt</th>
                  <th className="py-2.5 font-bold">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleReviewRows.map((row, i) => (
                  <tr key={`${row.questionId}-${i}`}>
                    <td className="py-3 pr-3 font-bold text-slate-800 dark:text-slate-200">
                      {row.clientNeedCode}
                    </td>
                    <td className="max-w-md py-3 pr-3 text-slate-700 dark:text-slate-300">
                      {row.stem}
                    </td>
                    <td className="py-3 pr-3 text-slate-500">{row.attemptTitle}</td>
                    <td className="py-3">
                      {row.correct ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 font-bold text-rose-800 dark:bg-rose-900/40 dark:text-rose-200">
                          <XCircle className="h-3 w-3" />
                          Missed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
