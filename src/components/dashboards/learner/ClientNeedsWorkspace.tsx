"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Filter,
  Layers,
  Target,
} from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type {
  FrontendAssessmentAttempt,
  FrontendStudyResource,
  PathwaySlug,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, LoadingCardSkeleton } from "@/components/ui/state-views";
import { ProgressBar } from "@/components/ui/progress";
import { ClientNeedsBarChart } from "@/components/analytics/AnalyticsCharts";

export function ClientNeedsWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const base = `/dashboards/${pathwaySlug}`;

  const [loading, setLoading] = useState(true);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<FrontendAssessmentAttempt[]>([]);
  const [resources, setResources] = useState<FrontendStudyResource[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | "weak" | "strong" | "unassessed">("all");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const svc = getFrontendDataService();
    Promise.all([svc.listAttempts(pathway), svc.listStudyResources(pathway)])
      .then(([a, r]) => {
        if (!active) return;
        setAttempts(a);
        setResources(r);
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

  const categories = useMemo(() => {
    const agg = new Map<string, { correct: number; total: number }>();
    for (const att of attempts) {
      for (const slice of att.clientNeedBreakdown) {
        const cur = agg.get(slice.code) ?? { correct: 0, total: 0 };
        cur.correct += slice.correct;
        cur.total += slice.total;
        agg.set(slice.code, cur);
      }
    }

    return profile.clientNeeds.map((cn) => {
      const stats = agg.get(cn.code);
      const total = stats?.total ?? 0;
      const correct = stats?.correct ?? 0;
      const score = total > 0 ? Math.round((correct / total) * 100) : null;
      const status: "strong" | "weak" | "unassessed" =
        score === null ? "unassessed" : score >= 70 ? "strong" : "weak";
      const linkedResources = resources.filter((r) => r.clientNeedCode === cn.code);

      return {
        ...cn,
        correct,
        total,
        score,
        status,
        linkedResources,
      };
    });
  }, [attempts, profile.clientNeeds, resources]);

  const filtered = useMemo(() => {
    return categories.filter((c) => {
      if (statusFilter === "all") return true;
      return c.status === statusFilter;
    });
  }, [categories, statusFilter]);

  const selected = categories.find((c) => c.code === selectedCode) ?? filtered[0] ?? categories[0];

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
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
        title={`${profile.displayName} Client Needs Ecosystem (Dev Mode)`}
        description="Official NCSBN Client Needs taxonomy preserved separately for RN and PN. Unassessed categories are explicitly separated from 0% performance."
      />

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            <Layers className="h-3.5 w-3.5" />
            {profile.displayName} Official 8-Domain Blueprint
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Client Needs Mastery & Remediation
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Inspect blueprint weights, identify weak domains, review linked clinical guides, and
            launch category-focused practice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          {(["all", "weak", "strong", "unassessed"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === f
                  ? "bg-[#142B4A] text-white dark:bg-teal-600"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {f === "all" ? "All (8)" : f}
            </button>
          ))}
        </div>
      </header>

      {/* Bar Chart Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Domain Mastery Overview
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> &ge;75% Strong
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> &lt;65% Priority Focus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Not Yet Assessed
            </span>
          </div>
        </div>
        <ClientNeedsBarChart
          data={categories.map((c) => ({ code: c.code, name: c.name, score: c.score }))}
        />
      </section>

      {/* Category Cards + Detail Inspector */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {filtered.map((cat) => {
            const isSelected = selected?.code === cat.code;
            return (
              <div
                key={cat.code}
                onClick={() => setSelectedCode(cat.code)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedCode(cat.code);
                  }
                }}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  isSelected
                    ? "border-teal-500 bg-teal-50/40 ring-1 ring-teal-500 dark:border-teal-500 dark:bg-teal-950/20"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#142B4A] px-2 py-0.5 text-xs font-bold text-white dark:bg-sky-700">
                        {cat.code}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {cat.name}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {cat.clinicalFocus}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="block text-[11px] font-semibold text-slate-500">
                      NCSBN Weight: {cat.ncsbnWeight}
                    </span>
                    {cat.score === null ? (
                      <span className="mt-1 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        Not yet assessed
                      </span>
                    ) : (
                      <span
                        className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          cat.score >= 70
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
                            : "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200"
                        }`}
                      >
                        {cat.score}% ({cat.correct}/{cat.total})
                      </span>
                    )}
                  </div>
                </div>

                {cat.score !== null && (
                  <ProgressBar
                    value={cat.score}
                    tone={cat.score >= 70 ? "emerald" : "amber"}
                    size="sm"
                    className="mt-3"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Category Detail Panel */}
        {selected && (
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="rounded-md bg-teal-100 px-2.5 py-1 text-xs font-bold text-teal-900 dark:bg-teal-900/50 dark:text-teal-200">
              {selected.code} · Weight {selected.ncsbnWeight}
            </span>
            <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              {selected.name}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {selected.clinicalFocus}
            </p>

            <div className="mt-4 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                {selected.status === "strong" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                )}
                <span>
                  {selected.status === "unassessed"
                    ? "No assessment items recorded yet"
                    : selected.status === "strong"
                      ? `On Track (${selected.score}% accuracy)`
                      : `Priority Remediation (${selected.score}% accuracy)`}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {selected.status === "unassessed"
                  ? "Launch a targeted StandAlone or CAT session to establish your baseline in this domain."
                  : selected.status === "weak"
                    ? "Review the linked study guide below and run a Tutor Mode StandAlone drill."
                    : "Maintain mastery with spaced repetition flashcards and periodic CAT checks."}
              </p>
            </div>

            <div className="mt-5 space-y-2">
              <Link
                href={`${base}/vista/assessment/standalone?clientNeed=${selected.code}`}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#142B4A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <Target className="h-4 w-4" />
                Practice {selected.code} (StandAlone)
              </Link>
              <Link
                href={`${base}/vista/assessment/cat?clientNeed=${selected.code}`}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Launch {selected.code} CAT Drill
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Linked Study Resources ({selected.linkedResources.length})
              </h3>
              {selected.linkedResources.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  Browse the Study Library for broader clinical topics covering {selected.name}.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {selected.linkedResources.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`${base}/vista/study/hub`}
                        className="flex items-start gap-2 rounded-lg p-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/40"
                      >
                        <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{r.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
