"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Layers,
  Search,
  Sparkles,
  Target,
} from "lucide-react";
import {
  useDistinctStrataSubjects,
  type StrataItem,
} from "@/lib/hooks/nexus/strata/learning/subjects/distinct/useDistinctStrataSubjects";
import { useRelativeStrataAssessmentResults } from "@/lib/hooks/nexus/strata/assessment/results/relative/useRelativeStrataAssessmentResults";
import {
  NCLEX_PN_CONFIG,
  NCLEX_RN_CONFIG,
} from "@/lib/config/nclexProgramIdentity";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import {
  PrepFordPageHeader,
  PrepFordStatTile,
  PrepFordSubjectCard,
} from "@/components/learner/PrepFordDesignSystem";
import { EmptyState } from "@/components/ui/state-views";

export function SubjectsOverviewWorkspace({
  pathwaySlug,
  defaultParentIdentifier,
}: {
  pathwaySlug: PathwaySlug;
  defaultParentIdentifier?: string;
}) {
  const isPn = pathwaySlug === "nclex-pn";
  const pathwayConfig = isPn ? NCLEX_PN_CONFIG : NCLEX_RN_CONFIG;
  const pathwayLabel = isPn ? "NCLEX-PN" : "NCLEX-RN";
  const base = `/dashboards/${pathwaySlug}`;

  const searchParams = useSearchParams();
  const parentStrataIdentifier =
    searchParams.get("identifier") ||
    defaultParentIdentifier ||
    pathwayConfig.primaryCourseGuidId;

  const [filterMode, setFilterMode] = useState<
    "all" | "featured" | "attempted" | "unstarted"
  >("all");

  const { filteredSubjects, subjectSearch, setSubjectSearch } =
    useDistinctStrataSubjects({
      parentIdentifier: parentStrataIdentifier,
      page: 1,
      perPage: 96,
      sortColumn: null,
      sortDirection: "asc",
    });

  const { filteredExamResults: allResults } =
    useRelativeStrataAssessmentResults({
      page: 1,
      perPage: 100,
      sortColumn: null,
      sortDirection: "asc",
    });

  const subjectProgressMap = useMemo(() => {
    const map = new Map<
      string,
      { total: number; count: number; passedCount: number }
    >();
    allResults.forEach((r) => {
      if (!r.subjectGuidId) return;
      const existing = map.get(r.subjectGuidId) ?? {
        total: 0,
        count: 0,
        passedCount: 0,
      };
      existing.total += r.percentageScore ?? 0;
      existing.count += 1;
      if (r.passed) existing.passedCount += 1;
      map.set(r.subjectGuidId, existing);
    });
    return map;
  }, [allResults]);

  const sortedSubjects = useMemo(() => {
    const orderOf = (value: unknown) => {
      const n = parseInt(String(value ?? "").trim(), 10);
      return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
    };
    const byOrder = (a: StrataItem, b: StrataItem) =>
      orderOf(a.order) - orderOf(b.order) ||
      (a.name ?? "").localeCompare(b.name ?? "", undefined, {
        numeric: true,
        sensitivity: "base",
      });

    const featured = filteredSubjects.filter((s) => s.isFeatured).sort(byOrder);
    const rest = filteredSubjects.filter((s) => !s.isFeatured).sort(byOrder);
    return [...featured, ...rest];
  }, [filteredSubjects]);

  const visibleSubjects = useMemo(() => {
    return sortedSubjects.filter((s) => {
      const key = s.guidId ?? String(s.id);
      const progress = subjectProgressMap.get(key);
      if (filterMode === "featured") return Boolean(s.isFeatured);
      if (filterMode === "attempted") return Boolean(progress);
      if (filterMode === "unstarted") return !progress;
      return true;
    });
  }, [sortedSubjects, subjectProgressMap, filterMode]);

  const attemptedCount = useMemo(() => {
    return sortedSubjects.filter((s) =>
      subjectProgressMap.has(s.guidId ?? String(s.id))
    ).length;
  }, [sortedSubjects, subjectProgressMap]);

  const averageScore = useMemo(() => {
    let total = 0;
    let count = 0;
    sortedSubjects.forEach((s) => {
      const entry = subjectProgressMap.get(s.guidId ?? String(s.id));
      if (entry) {
        total += entry.total;
        count += entry.count;
      }
    });
    return count > 0 ? `${Math.round(total / count)}%` : "—";
  }, [sortedSubjects, subjectProgressMap]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <PrepFordPageHeader
        eyebrow={`${pathwayLabel} Subject Mastery`}
        title={`${pathwayLabel} Clinical Subjects`}
        description="Explore curriculum subjects, inspect your assessment progress, and launch subject-scoped practice exams or clinical study guides."
        breadcrumbs={[
          { label: "Dashboard", href: base },
          { label: "Subjects" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${base}/vista/study/hub`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D6E9E3] bg-[#F1F6F4] px-3.5 py-2 text-xs font-bold text-[#193B42] transition hover:bg-[#D6E9E3] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Study Library
            </Link>
            <Link
              href={`${base}/vista/assessment/standalone`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A6265] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#193B42]"
            >
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              StandAlone Quiz
            </Link>
          </div>
        }
      />

      {/* Summary Stats */}
      <section aria-label="Subject progress summary" className="grid gap-4 sm:grid-cols-3">
        <PrepFordStatTile
          label="Curriculum Subjects"
          value={sortedSubjects.length}
          sublabel={sortedSubjects[0]?.courseName ?? pathwayConfig.primaryCourseName}
          icon={<Layers className="h-4 w-4" aria-hidden="true" />}
          tone="teal"
        />
        <PrepFordStatTile
          label="Subjects Attempted"
          value={attemptedCount}
          sublabel={
            sortedSubjects.length > 0
              ? `${Math.round((attemptedCount / sortedSubjects.length) * 100)}% explored`
              : "No subjects loaded"
          }
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="navy"
        />
        <PrepFordStatTile
          label="Subject Average"
          value={averageScore}
          sublabel={attemptedCount > 0 ? "Across completed subject exams" : "Complete an exam to track"}
          icon={<GraduationCap className="h-4 w-4" aria-hidden="true" />}
          tone="gold"
        />
      </section>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D6E9E3] bg-[#F1F6F4]/70 p-3 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={subjectSearch}
            onChange={(e) => setSubjectSearch(e.target.value)}
            placeholder={`Search ${pathwayLabel} subjects...`}
            aria-label={`Search ${pathwayLabel} subjects`}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A6265] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter subjects">
          {(
            [
              { id: "all", label: "All" },
              { id: "featured", label: "High-Yield" },
              { id: "attempted", label: "Attempted" },
              { id: "unstarted", label: "Not Started" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilterMode(opt.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                filterMode === opt.id
                  ? "bg-[#0A6265] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subject Grid */}
      {visibleSubjects.length === 0 ? (
        <EmptyState
          title="No Matching Subjects"
          description={
            subjectSearch || filterMode !== "all"
              ? "Try clearing your search query or switching the subject filter."
              : `No ${pathwayLabel} subjects were returned for this course yet.`
          }
          action={
            subjectSearch || filterMode !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setSubjectSearch("");
                  setFilterMode("all");
                }}
                className="inline-flex items-center rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
              >
                Reset Filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSubjects.map((subject) => {
            const identifier = subject.guidId ?? String(subject.id);
            const progress = subjectProgressMap.get(identifier);
            const avg = progress ? Math.round(progress.total / progress.count) : null;
            const title = subject.name || "Clinical Subject";

            return (
              <PrepFordSubjectCard
                key={identifier}
                title={title}
                description={subject.description}
                code={subject.code}
                isFeatured={Boolean(subject.isFeatured)}
                questionCount={null}
                masteryPercent={avg}
                attemptedCount={progress?.count ?? null}
                passedCount={progress?.passedCount ?? null}
                primaryHref={`${base}/vista/assessment/exams/distinct/overview?level=subject&identifier=${encodeURIComponent(
                  identifier
                )}`}
                primaryLabel="Practice Subject"
                secondaryHref={`${base}/vista/study/hub`}
                secondaryLabel="Study Guides"
              />
            );
          })}
        </div>
      )}

      {/* Focused Custom Practice Callout */}
      <section className="rounded-2xl border border-[#C58B43]/30 bg-[#F5EDE2]/60 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A6623] dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Focused Practice Builder
            </span>
            <h2 className="mt-1 text-base font-bold text-[#193B42] dark:text-white">
              Want to combine Client Needs categories or practice in Tutor Mode?
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Launch a custom StandAlone Quiz or explore {pathwayLabel} flashcards and clinical cheat sheets.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`${base}/vista/assessment/standalone`}
              className="inline-flex items-center rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42]"
            >
              Configure StandAlone Quiz
            </Link>
            <Link
              href={`${base}/vista/study/flashcards`}
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#193B42] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              Open Flashcards
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
