"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Flame,
  GraduationCap,
  Layers,
  PlaySquare,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  CLINICAL_PATHWAY_PROFILES,
} from "@/lib/learner/clinicalPathway";
import {
  computeReadinessTier,
  getFrontendDataService,
  slugFromPathway,
} from "@/lib/frontend-data/service";
import type {
  FrontendAssessmentAttempt,
  FrontendFlashcardDeck,
  FrontendStudyResource,
  FrontendSubject,
  FrontendUserProfile,
  NclexPathwayId,
} from "@/lib/frontend-data/types";
import {
  fetchBackendPathwayExams,
  type BackendExamSummary,
} from "@/lib/learner/backendAssessments";
import { DevSimulationBanner, LoadingCardSkeleton } from "@/components/ui/state-views";
import { ProgressBar } from "@/components/ui/progress";
import {
  ClientNeedsBarChart,
  KpiCard,
  PerformanceTrendAreaChart,
} from "@/components/analytics/AnalyticsCharts";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";

export function FrontendDashboardHub({ pathway }: { pathway: NclexPathwayId }) {
  const ai = useOptionalPrepFordAi();
  const pathwaySlug = slugFromPathway(pathway);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const base = `/dashboards/${pathwaySlug}`;

  const [loading, setLoading] = useState(true);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [user, setUser] = useState<FrontendUserProfile | null>(null);
  const [attempts, setAttempts] = useState<FrontendAssessmentAttempt[]>([]);
  const [decks, setDecks] = useState<FrontendFlashcardDeck[]>([]);
  const [resources, setResources] = useState<FrontendStudyResource[]>([]);
  const [subjects, setSubjects] = useState<FrontendSubject[]>([]);
  const [backendExams, setBackendExams] = useState<BackendExamSummary[]>([]);
  const [catalogueError, setCatalogueError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setCatalogueLoading(true);
    setProviderError(null);
    setCatalogueError(null);
    try {
      const svc = getFrontendDataService();
      const corePromise = Promise.all([
        svc.getActiveUser().catch(() => null),
        svc.listAttempts(pathway),
        svc.listFlashcardDecks(pathway),
        svc.listStudyResources(pathway),
      ]);

      const cataloguePromise = Promise.all([
        svc.listSubjects(pathway).then(
          (data) => ({ ok: true as const, data }),
          (err) => ({ ok: false as const, error: err instanceof Error ? err.message : "Unable to load subjects." })
        ),
        svc.isSimulated
          ? Promise.resolve({ ok: true as const, data: [] as BackendExamSummary[] })
          : fetchBackendPathwayExams(pathway).then(
              (data) => ({ ok: true as const, data }),
              (err) => ({ ok: false as const, error: err instanceof Error ? err.message : "Unable to load exams." })
            ),
      ]);

      const [u, a, d, r] = await corePromise;
      setUser(u);
      setAttempts(a);
      setDecks(d);
      setResources(r);
      setLoading(false);

      const [subjRes, examRes] = await cataloguePromise;
      if (subjRes.ok) setSubjects(subjRes.data);
      if (examRes.ok) setBackendExams(examRes.data);
      if (!subjRes.ok || !examRes.ok) {
        const msgs = [!subjRes.ok ? subjRes.error : null, !examRes.ok ? examRes.error : null].filter(Boolean);
        setCatalogueError(msgs.join(" "));
      }
    } catch (err) {
      setProviderError(
        err instanceof Error
          ? err.message
          : "Live assessment provider is currently unavailable."
      );
    } finally {
      setLoading(false);
      setCatalogueLoading(false);
    }
  }, [pathway]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setAiPageContext = ai?.setPageContext;

  useEffect(() => {
    if (!setAiPageContext || loading) return;
    const avgScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + a.scorePercent, 0) / attempts.length)
        : null;
    setAiPageContext({
      route: base,
      pageType: "dashboard",
      pathway,
      performance: {
        averageScore: avgScore,
        totalAttempts: attempts.length,
      },
      flashcards: {
        activeDeckTitle: decks[0]?.title,
      },
    });
  }, [setAiPageContext, loading, base, pathway, attempts, decks]);

  const handleReset = async () => {
    await getFrontendDataService().resetDevState();
    await loadData();
  };

  const stats = useMemo(() => {
    const catAttempts = attempts.filter((a) => a.mode === "cat");
    const ratAttempts = attempts.filter((a) => a.mode === "rat");
    const standaloneAttempts = attempts.filter((a) => a.mode === "standalone");

    const avgScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + a.scorePercent, 0) / attempts.length)
        : null;

    const latestRat = ratAttempts[0] ?? null;
    const readinessTier = latestRat
      ? latestRat.readinessTier ?? computeReadinessTier(latestRat.scorePercent)
      : avgScore !== null
        ? computeReadinessTier(avgScore)
        : null;

    const totalCards = decks.reduce((s, d) => s + d.cards.length, 0);
    const completedResources = resources.filter((r) => r.readCompleted).length;

    // Aggregate Client Needs across attempts while keeping unassessed categories strictly null
    const needMap = new Map<string, { correct: number; total: number }>();
    for (const a of attempts) {
      for (const slice of a.clientNeedBreakdown) {
        const cur = needMap.get(slice.code) ?? { correct: 0, total: 0 };
        cur.correct += slice.correct;
        cur.total += slice.total;
        needMap.set(slice.code, cur);
      }
    }

    const clientNeedsData = profile.clientNeeds.map((cn) => {
      const agg = needMap.get(cn.code);
      const score = agg && agg.total > 0 ? Math.round((agg.correct / agg.total) * 100) : null;
      return {
        code: cn.code,
        name: cn.name,
        weight: cn.ncsbnWeight,
        score,
        total: agg?.total ?? 0,
      };
    });

    const weakAreas = clientNeedsData
      .filter((c) => c.score !== null && c.score < 70)
      .sort((a, b) => (a.score ?? 0) - (b.score ?? 0));

    const unassessedAreas = clientNeedsData.filter((c) => c.score === null);

    const trendData = [...attempts]
      .reverse()
      .map((a, idx) => ({
        label: `#${idx + 1} ${a.mode.toUpperCase()}`,
        score: a.scorePercent,
        mode: a.mode,
      }));

    return {
      catAttempts,
      ratAttempts,
      standaloneAttempts,
      avgScore,
      latestRat,
      readinessTier,
      totalCards,
      completedResources,
      clientNeedsData,
      weakAreas,
      unassessedAreas,
      trendData,
    };
  }, [attempts, decks, resources, profile.clientNeeds]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={2} />
        <div className="grid gap-4 md:grid-cols-3">
          <LoadingCardSkeleton rows={2} />
          <LoadingCardSkeleton rows={2} />
          <LoadingCardSkeleton rows={2} />
        </div>
      </div>
    );
  }

  return (
    <div
      data-pathway={pathway}
      className="mx-auto max-w-7xl space-y-6 overflow-x-clip px-4 py-6 sm:px-6"
    >
      {providerError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C58B43]/50 bg-[#F5EDE2] px-4 py-3 text-xs font-medium text-[#193B42] dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <span>{providerError}</span>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A6265] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}
      <DevSimulationBanner onReset={handleReset} />

      {/* Personalized Pathway Hero */}
      <section
        aria-label={`${profile.displayName} workspace overview`}
        className="rounded-3xl border border-[#D6E9E3] bg-gradient-to-br from-white via-[#F1F6F4] to-[#D6E9E3]/45 p-6 text-[#193B42] shadow-sm sm:p-8 dark:border-teal-800/60 dark:from-[#193B42] dark:via-[#124E52] dark:to-[#0A6265] dark:text-white dark:shadow-lg"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#D6E9E3] bg-[#D6E9E3]/70 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#0A6265] dark:border-transparent dark:bg-[#D6E9E3]/20 dark:text-[#D6E9E3]">
                {profile.displayName} Pathway
              </span>
              <span className="rounded-full border border-[#C58B43]/35 bg-[#F5EDE2] px-3 py-1 text-xs font-semibold text-[#8A5A1E] dark:border-transparent dark:bg-[#C58B43]/25 dark:text-[#F5EDE2]">
                {profile.frameworkName}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#193B42] sm:text-3xl dark:text-white">
              Welcome back, {user?.fullName?.split(",")[0] ?? `${profile.shortLabel} Candidate`}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#193B42]/80 dark:text-[#F1F6F4]/90">
              {profile.scopeSummary} Track your CAT adaptive drills, Readiness Assessment Tests (RAT),
              StandAlone banks, and NCSBN Client Needs mastery in one workspace.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`${base}/vista/assessment/cat`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A6265] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#193B42] dark:bg-[#F1F6F4] dark:text-[#193B42] dark:hover:bg-white"
            >
              <Activity className="h-4 w-4 text-[#D6E9E3] dark:text-[#0A6265]" />
              Launch CAT
            </Link>
            <Link
              href={`${base}/vista/assessment/rat`}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D6E9E3] bg-white px-4 py-2.5 text-sm font-bold text-[#193B42] shadow-2xs transition hover:border-[#C58B43]/50 hover:bg-[#F5EDE2]/70 dark:border-white/30 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
            >
              <Award className="h-4 w-4 text-[#C58B43] dark:text-[#F5EDE2]" />
              Start RAT
            </Link>
            <Link
              href={`${base}/vista/assessment/standalone`}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D6E9E3] bg-white px-4 py-2.5 text-sm font-bold text-[#193B42] shadow-2xs transition hover:border-[#0A6265]/40 hover:bg-[#F1F6F4] dark:border-white/30 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
            >
              <Target className="h-4 w-4 text-[#0A6265] dark:text-[#D6E9E3]" />
              StandAlone Test
            </Link>
          </div>
        </div>

        {/* Distinct RN (6-step CJMM) vs PN (4-step Procedural Care) Strip */}
        <div
          className={`mt-6 grid gap-2.5 sm:grid-cols-2 ${
            profile.judgmentSteps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
          }`}
        >
          {profile.judgmentSteps.map((s) => (
            <div
              key={s.step}
              className="rounded-xl border border-[#D6E9E3] bg-white/90 px-3.5 py-2.5 shadow-2xs dark:border-white/15 dark:bg-white/10 dark:backdrop-blur-xs"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0A6265] dark:text-[#D6E9E3]">
                Step {s.step} — {s.title}
              </p>
              <p className="mt-0.5 text-xs text-[#193B42]/80 dark:text-[#F1F6F4]/85">{s.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core KPI Grid */}
      <section aria-label="Performance overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={getFrontendDataService().isSimulated ? "Simulated Readiness" : "Readiness Tier"}
          value={stats.readinessTier ?? "Not Assessed"}
          subtext={
            stats.latestRat
              ? `Latest RAT: ${stats.latestRat.scorePercent}%${getFrontendDataService().isSimulated ? " (Dev Simulation)" : ""}`
              : "Complete a RAT to compute tier"
          }
          icon={<Award className="h-5 w-5" />}
          tone="teal"
        />
        <KpiCard
          label="Average Score"
          value={stats.avgScore !== null ? `${stats.avgScore}%` : "—"}
          subtext={
            getFrontendDataService().isSimulated
              ? `${attempts.length} recorded simulated attempts`
              : `${attempts.length} recorded ${attempts.length === 1 ? "attempt" : "attempts"}`
          }
          icon={<TrendingUp className="h-5 w-5" />}
          tone="navy"
        />
        <KpiCard
          label="Study Streak"
          value={`${user?.studyStreakDays ?? 0} Days`}
          subtext={`Goal: ${user?.preferences.dailyStudyGoalMinutes ?? 45} min/day`}
          icon={<Flame className="h-5 w-5" />}
          tone="amber"
        />
        <KpiCard
          label="Study Studio"
          value={`${stats.completedResources}/${resources.length} Guides`}
          subtext={`${stats.totalCards} SM-2 flashcards ready`}
          icon={<Sparkles className="h-5 w-5" />}
          tone="emerald"
        />
      </section>

      {/* Continue Learning & Daily Study Overview */}
      <section aria-label="Continue learning and daily study" className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-[#D6E9E3] bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6E9E3]/80 px-2.5 py-0.5 text-[11px] font-bold text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Continue Learning
            </span>
            {attempts[0] ? (
              <>
                <h2 className="mt-2.5 text-base font-bold text-[#193B42] dark:text-white">
                  {attempts[0].title}
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Last {attempts[0].mode.toUpperCase()} attempt · {attempts[0].scorePercent}% ({attempts[0].correctCount}/{attempts[0].totalQuestions} correct) · {new Date(attempts[0].completedAt).toLocaleDateString()}
                </p>
              </>
            ) : subjects[0] ? (
              <>
                <h2 className="mt-2.5 text-base font-bold text-[#193B42] dark:text-white">
                  Start with {subjects[0].title}
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Begin your {profile.shortLabel} preparation by exploring subject topics or launching a focused StandAlone quiz.
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-2.5 text-base font-bold text-[#193B42] dark:text-white">
                  Begin Your {profile.shortLabel} Study Journey
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  No completed assessments recorded yet. Start with a subject overview or a focused Tutor Mode session.
                </p>
              </>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={
                attempts[0]
                  ? `${base}/vista/assessment/exams/reports/absolute`
                  : `${base}/vista/learning/subjects/distinct/overview`
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A6265] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#193B42]"
            >
              {attempts[0] ? "Review Previous Tests" : "Browse Subjects"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href={`${base}/vista/assessment/standalone`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F1F6F4] px-3.5 py-2 text-xs font-bold text-[#193B42] transition hover:bg-[#D6E9E3] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              Quick Practice
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#C58B43]/35 bg-[#F5EDE2]/50 p-5 shadow-2xs dark:border-amber-900/40 dark:bg-amber-950/20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C58B43]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#8A5A1E] dark:bg-amber-900/40 dark:text-amber-200">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Daily Study &amp; Question of the Day
            </span>
            <h2 className="mt-2.5 text-base font-bold text-[#193B42] dark:text-white">
              Stay on Track with Today&apos;s {profile.shortLabel} Plan
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Answer today&apos;s deterministic clinical Question of the Day and organize your exam-date study schedule.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`${base}/vista/study/question-of-the-day`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#193B42] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#0A6265]"
            >
              Question of the Day
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href={`${base}/vista/study/schedule`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#193B42] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              Study Schedule
            </Link>
          </div>
        </div>
      </section>

      {/* Distinct Assessment Modes Row: CAT, RAT, StandAlone */}
      <section aria-label="Assessment modes" className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-[#D6E9E3] bg-card p-5 shadow-xs dark:border-slate-800">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6E9E3] px-2.5 py-1 text-xs font-bold text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
                <Activity className="h-3.5 w-3.5" />
                CAT — Adaptive Mode
              </span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {stats.catAttempts.length} completed
              </span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#193B42] dark:text-white">
              Computer Adaptive Testing
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Adaptive difficulty-stepping questions with Client Need filtering, calm timer,
              scratchpad, and adaptive stopping summary.
            </p>
          </div>
          <Link
            href={`${base}/vista/assessment/cat`}
            className="mt-4 inline-flex items-center justify-between rounded-xl bg-[#0A6265] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193B42]"
          >
            <span>Open CAT Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#D6E9E3] bg-card p-5 shadow-xs dark:border-slate-800">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EDE2] px-2.5 py-1 text-xs font-bold text-[#C58B43] dark:bg-amber-950/50 dark:text-amber-300">
                <Award className="h-3.5 w-3.5" />
                RAT — Readiness Test
              </span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {stats.ratAttempts.length} completed
              </span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#193B42] dark:text-white">
              Readiness Assessment Test
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Fixed-length timed readiness simulation scored against the 4-tier readiness scale
              (Very High, High, Borderline, Low).
            </p>
          </div>
          <Link
            href={`${base}/vista/assessment/rat`}
            className="mt-4 inline-flex items-center justify-between rounded-xl bg-[#193B42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0A6265]"
          >
            <span>Open RAT Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#D6E9E3] bg-card p-5 shadow-xs dark:border-slate-800">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6E9E3]/70 px-2.5 py-1 text-xs font-bold text-[#193B42] dark:bg-emerald-950/60 dark:text-emerald-300">
                <Target className="h-3.5 w-3.5" />
                StandAlone Mode
              </span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {stats.standaloneAttempts.length} completed
              </span>
            </div>
            <h2 className="mt-3 text-lg font-bold text-[#193B42] dark:text-white">
              StandAlone Practice & Exams
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Build targeted drills by Subject or Client Need in Tutor Mode (instant rationales) or
              Assessment Mode with exact SATA count enforcement.
            </p>
          </div>
          <Link
            href={`${base}/vista/assessment/standalone`}
            className="mt-4 inline-flex items-center justify-between rounded-xl border border-[#0A6265]/40 bg-[#F1F6F4] px-4 py-2.5 text-sm font-semibold text-[#193B42] transition hover:bg-[#D6E9E3] dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            <span>Open StandAlone Bank</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Backend-Provisioned Subjects, Exams & AI Tutor Entry */}
      <section aria-label="Curriculum, exams and AI tutor" className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-[#D6E9E3] bg-card p-5 shadow-xs dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#193B42] dark:text-white">
              {profile.shortLabel} Subjects
            </h2>
            <Link
              href={`${base}/vista/learning/subjects/distinct/overview`}
              className="text-xs font-semibold text-[#0A6265] hover:underline dark:text-teal-400"
            >
              View All ({subjects.length})
            </Link>
          </div>
          {catalogueLoading && subjects.length === 0 ? (
            <p className="mt-3 rounded-xl border border-[#D6E9E3] bg-[#F1F6F4] p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              Loading {profile.displayName} subjects…
            </p>
          ) : catalogueError && subjects.length === 0 ? (
            <p className="mt-3 rounded-xl border border-[#C58B43]/40 bg-[#F5EDE2]/70 p-3 text-xs text-[#193B42] dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
              {catalogueError}
            </p>
          ) : subjects.length === 0 ? (
            <p className="mt-3 rounded-xl border border-[#D6E9E3] bg-[#F1F6F4] p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              No backend-provisioned {profile.displayName} subjects returned for this session yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {subjects.slice(0, 4).map((subj) => (
                <li key={subj.id}>
                  <Link
                    href={`${base}/vista/learning/subjects/distinct/overview`}
                    className="flex items-center justify-between rounded-xl border border-[#D6E9E3]/80 bg-[#F1F6F4]/70 px-3 py-2 text-xs font-semibold text-[#193B42] transition hover:border-[#0A6265]/40 hover:bg-[#D6E9E3]/40 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#0A6265] dark:text-teal-400" />
                      <span className="truncate">{subj.title}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                      {subj.questionCount > 0 ? `${subj.questionCount} Qs` : "Subject"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0 rounded-2xl border border-[#D6E9E3] bg-card p-5 shadow-xs dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#193B42] dark:text-white">
              {profile.shortLabel} Examinations
            </h2>
            <Link
              href={`${base}/vista/assessment/exams/distinct/overview`}
              className="text-xs font-semibold text-[#0A6265] hover:underline dark:text-teal-400"
            >
              Browse Catalog
            </Link>
          </div>
          {backendExams.length === 0 ? (
            <p className="mt-3 rounded-xl border border-[#D6E9E3] bg-[#F1F6F4] p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              {getFrontendDataService().isSimulated
                ? "Simulated preview active. Open CAT, RAT, or StandAlone to practice."
                : `Open the ${profile.displayName} Exams catalog to view available examinations for your account.`}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {backendExams.slice(0, 4).map((exam) => (
                <li key={exam.guidId}>
                  <Link
                    href={`/web/${pathwaySlug}/vista/exam/generic?mode=Exam&identifier=${encodeURIComponent(exam.guidId)}`}
                    className="flex items-center justify-between rounded-xl border border-[#D6E9E3]/80 bg-[#F1F6F4]/70 px-3 py-2 text-xs font-semibold text-[#193B42] transition hover:border-[#0A6265]/40 hover:bg-[#D6E9E3]/40 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100"
                  >
                    <span className="truncate pr-2">{exam.title}</span>
                    <span className="shrink-0 rounded-md bg-[#D6E9E3] px-2 py-0.5 text-[10px] font-bold text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
                      {exam.questionsCount !== null ? `${exam.questionsCount} Qs` : exam.type}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#C58B43]/40 bg-[#F5EDE2]/70 p-5 shadow-xs dark:border-amber-800/50 dark:bg-slate-900">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A6265] px-2.5 py-1 text-[11px] font-bold text-white">
              <Sparkles className="h-3 w-3" />
              PrepFord AI Tutor
            </span>
            <h2 className="mt-3 text-base font-bold text-[#193B42] dark:text-white">
              {profile.displayName} Clinical Reasoning Assistant
            </h2>
            <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
              Ask for {profile.shortLabel}-scoped clinical rationales, study schedules, or weak-domain remediation plans.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => ai?.openAi()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#193B42] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Open AI Tutor
            </button>
            <Link
              href={`${base}/vista/subscriptions`}
              className="inline-flex items-center gap-1 rounded-xl border border-[#C58B43]/50 bg-white/80 px-3 py-2 text-xs font-semibold text-[#193B42] hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <CreditCard className="h-3.5 w-3.5 text-[#C58B43]" />
              Plan
            </Link>
          </div>
        </div>
      </section>

      {/* Study Schedule & Account Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D6E9E3] bg-[#F1F6F4]/80 px-5 py-3.5 text-xs text-[#193B42] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Clock className="h-4 w-4 text-[#0A6265] dark:text-teal-400" />
            Daily Study Goal: {user?.preferences.dailyStudyGoalMinutes ?? 45} min/day
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Calendar className="h-4 w-4 text-[#C58B43]" />
            Target Exam: {user?.targetExamDate || "Not scheduled yet"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`${base}/vista/assessment/exams/reports/distinct`}
            className="font-semibold text-[#0A6265] hover:underline dark:text-teal-400"
          >
            Assessment History
          </Link>
          <Link
            href={`${base}/vista/profile`}
            className="font-semibold text-[#193B42] hover:underline dark:text-slate-300"
          >
            Account & Preferences
          </Link>
        </div>
      </section>

      {/* Analytics Row: Trend + Client Needs */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Performance Trajectory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {getFrontendDataService().isSimulated
                  ? "Simulated score trend across CAT, RAT & StandAlone attempts"
                  : "Score trend across CAT, RAT & StandAlone attempts"}
              </p>
            </div>
            <Link
              href={`${base}/vista/performance`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Full Analytics
            </Link>
          </div>
          <PerformanceTrendAreaChart data={stats.trendData} />
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {profile.shortLabel} Client Needs Mastery
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gray bars indicate domains not yet assessed (distinct from 0%)
              </p>
            </div>
            <Link
              href={`${base}/vista/client-needs`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              <Layers className="h-3.5 w-3.5" />
              Explore All 8
            </Link>
          </div>
          <ClientNeedsBarChart
            data={stats.clientNeedsData.map((c) => ({
              code: c.code,
              name: c.name,
              score: c.score,
            }))}
          />
        </div>
      </section>

      {/* Recommendations + Recent Activity + Quick Study Links */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Study Recommendations */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Priority Study Focus
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Derived strictly from recorded attempts (no fabricated gaps)
          </p>
          <div className="mt-4 space-y-3">
            {stats.weakAreas.length > 0 ? (
              stats.weakAreas.slice(0, 3).map((w) => (
                <div
                  key={w.code}
                  className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/20"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-amber-950 dark:text-amber-200">
                    <span>
                      {w.code} — {w.name}
                    </span>
                    <span>{w.score}%</span>
                  </div>
                  <ProgressBar value={w.score ?? 0} tone="amber" size="sm" className="mt-2" />
                  <Link
                    href={`${base}/vista/assessment/standalone?clientNeed=${w.code}`}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline dark:text-teal-300"
                  >
                    Practice {w.code} questions <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))
            ) : attempts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
                Complete a CAT, RAT, or StandAlone assessment to identify priority study areas.
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-200">
                <CheckCircle2 className="mb-1 h-4 w-4" />
                All assessed Client Needs are currently at or above 70%.
              </div>
            )}

            {stats.unassessedAreas.length > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Not yet assessed ({stats.unassessedAreas.length}):{" "}
                <span className="font-semibold">
                  {stats.unassessedAreas.map((u) => u.code).join(", ")}
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Recent Assessment Activity
          </h2>
          <div className="mt-4 space-y-2.5">
            {attempts.length === 0 ? (
              <p className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                No recent assessment attempts recorded yet.
              </p>
            ) : (
              attempts.slice(0, 4).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {a.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {a.mode.toUpperCase()} · {a.totalQuestions} items ·{" "}
                    {new Date(a.completedAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-teal-100 px-2.5 py-1 text-xs font-bold text-teal-900 dark:bg-teal-900/50 dark:text-teal-200">
                  {a.scorePercent}%
                </span>
              </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Actions into Learning Ecosystem */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Study Studio Quick Actions
          </h2>
          <div className="mt-4 grid gap-2.5">
            <Link
              href={`${base}/vista/study/hub`}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-teal-600" />
                Study Library & Guides
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link
              href={`${base}/vista/study/flashcards`}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                SM-2 Flashcards ({stats.totalCards})
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link
              href={`${base}/vista/study/notes`}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span className="inline-flex items-center gap-2">
                <Layers className="h-4 w-4 text-sky-600" />
                Clinical Study Notes
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link
              href={`${base}/vista/study/videos`}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span className="inline-flex items-center gap-2">
                <PlaySquare className="h-4 w-4 text-emerald-600" />
                Clinical Video Lectures
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link
              href={`${base}/vista/study/cheat-sheets`}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span className="inline-flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[#0A6265]" />
                Clinical Cheat Sheets
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link
              href={`${base}/vista/study/case-studies`}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <span className="inline-flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#C58B43]" />
                NGN Case Studies &amp; Question Types
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
