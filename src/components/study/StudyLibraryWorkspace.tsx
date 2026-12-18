"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  CopyPlus,
  Search,
  Sparkles,
} from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type {
  FrontendCourse,
  FrontendStudyResource,
  FrontendSubject,
  PathwaySlug,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, EmptyState, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";
import { ProgressBar } from "@/components/ui/progress";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function StudyMarkdownContent({ markdown }: { markdown: string }) {
  const lines = markdown.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (key: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={key} className="my-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        {listItems.map((item, i) => (
          <li key={i}>{renderInlineBold(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`ul-${idx}`);
      return;
    }
    if (line.startsWith("### ")) {
      flushList(`ul-${idx}`);
      blocks.push(
        <h3 key={`h3-${idx}`} className="mt-5 mb-2 text-base font-bold text-slate-900 dark:text-white">
          {renderInlineBold(line.slice(4))}
        </h3>
      );
      return;
    }
    if (line.startsWith("## ")) {
      flushList(`ul-${idx}`);
      blocks.push(
        <h2 key={`h2-${idx}`} className="mt-5 mb-2 text-lg font-bold text-slate-900 dark:text-white">
          {renderInlineBold(line.slice(3))}
        </h2>
      );
      return;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(line.slice(2));
      return;
    }
    flushList(`ul-${idx}`);
    blocks.push(
      <p key={`p-${idx}`} className="my-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        {renderInlineBold(line)}
      </p>
    );
  });
  flushList("ul-end");

  return <div className="mt-5">{blocks}</div>;
}

export function StudyLibraryWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<FrontendCourse[]>([]);
  const [subjects, setSubjects] = useState<FrontendSubject[]>([]);
  const [resources, setResources] = useState<FrontendStudyResource[]>([]);

  const [selectedCourseId, setSelectedCourseId] = useState("ALL");
  const [selectedSubjectId, setSelectedSubjectId] = useState("ALL");
  const [highYieldOnly, setHighYieldOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [activeResourceId, setActiveResourceId] = useState<string | null>(null);
  const [cloneMessage, setCloneMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const svc = getFrontendDataService();
      const [c, s, r] = await Promise.all([
        svc.listCourses(pathway),
        svc.listSubjects(pathway),
        svc.listStudyResources(pathway),
      ]);
      setCourses(c);
      setSubjects(s);
      setResources(r);
      setActiveResourceId((prev) => prev ?? r[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load study library resources.");
    } finally {
      setLoading(false);
    }
  }, [pathway]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const ai = useOptionalPrepFordAi();
  useEffect(() => {
    if (!ai || loading) return;
    const activeRes = resources.find((r) => r.id === activeResourceId) ?? resources[0];
    ai.setPageContext({
      route: `/dashboards/${pathwaySlug}/vista/study/hub`,
      pageType: "study-library",
      pathway,
      topic: activeRes?.topic,
      studyLibrary: {
        domain: activeRes?.clientNeedCode,
        resourceTitle: activeRes?.title,
        resourceSummary: activeRes?.summary,
      },
    });
  }, [ai, loading, pathwaySlug, pathway, resources, activeResourceId]);

  const filteredResources = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (selectedCourseId !== "ALL" && r.courseId !== selectedCourseId) return false;
      if (selectedSubjectId !== "ALL" && r.subjectId !== selectedSubjectId) return false;
      if (highYieldOnly && !r.highYield) return false;
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !r.topic.toLowerCase().includes(q) &&
        !r.summary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [resources, selectedCourseId, selectedSubjectId, highYieldOnly, search]);

  const activeResource =
    filteredResources.find((r) => r.id === activeResourceId) ?? filteredResources[0] ?? null;

  const completedCount = resources.filter((r) => r.readCompleted).length;
  const progressPct =
    resources.length > 0 ? Math.round((completedCount / resources.length) * 100) : 0;

  const handleToggleRead = async (id: string) => {
    const updated = await getFrontendDataService().toggleResourceRead(id);
    setResources((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const handleToggleBookmark = async (id: string) => {
    const updated = await getFrontendDataService().toggleResourceBookmark(id);
    setResources((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const handleCloneToNotes = async (res: FrontendStudyResource) => {
    await getFrontendDataService().saveNote({
      pathway,
      title: `Study Guide: ${res.title}`,
      content: `${res.summary}\n\n${res.contentMarkdown}`,
      folder: res.topic,
      tags: [res.clientNeedCode, "Cloned Guide"],
    });
    setCloneMessage(`Cloned "${res.title}" to your Study Notes.`);
    window.setTimeout(() => setCloneMessage(null), 3500);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <ErrorState title="Unable to Load Study Library" description={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 overflow-x-clip px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title={`${profile.displayName} Study Library (Dev Mode)`}
        description="Explore the Programme -> Course -> Subject -> Topic -> Learning Resource hierarchy with reading progress, bookmarks, and clone-to-notes."
      />

      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            <BookOpen className="h-3.5 w-3.5" />
            {profile.displayName} Curriculum Hierarchy
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Study Library & Clinical Guides
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {courses.length} Courses · {subjects.length} Subjects · {resources.length} Curated
            Resources
          </p>
        </div>

        <div className="w-full max-w-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>Reading Progress</span>
            <span>
              {completedCount}/{resources.length} ({progressPct}%)
            </span>
          </div>
          <ProgressBar value={progressPct} tone="emerald" size="md" className="mt-1.5" />
        </div>
      </header>

      {/* Filter Bar */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics or guides..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <select
          aria-label="Filter by course"
          value={selectedCourseId}
          onChange={(e) => {
            setSelectedCourseId(e.target.value);
            setSelectedSubjectId("ALL");
          }}
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="ALL">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}: {c.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by subject"
          value={selectedSubjectId}
          onChange={(e) => setSelectedSubjectId(e.target.value)}
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="ALL">All Subjects</option>
          {subjects
            .filter((s) => selectedCourseId === "ALL" || s.courseId === selectedCourseId)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.clientNeedCode} — {s.title}
              </option>
            ))}
        </select>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={highYieldOnly}
            onChange={(e) => setHighYieldOnly(e.target.checked)}
            className="h-4 w-4 rounded accent-teal-600"
          />
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          High-Yield Only
        </label>
      </div>

      {cloneMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {cloneMessage}
        </div>
      )}

      {/* Split Resource List + Reader */}
      {filteredResources.length === 0 ? (
        <EmptyState
          title="No matching study resources"
          description="Try clearing your search or selecting a different course/subject."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3">
            {filteredResources.map((res) => {
              const isSelected = activeResource?.id === res.id;
              return (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => setActiveResourceId(res.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? "border-teal-600 bg-teal-50/50 ring-1 ring-teal-600 dark:border-teal-400 dark:bg-teal-950/30"
                      : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="rounded bg-[#142B4A] px-2 py-0.5 text-white dark:bg-sky-700">
                      {res.clientNeedCode}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock className="h-3 w-3" /> {res.estimatedMinutes}m
                    </span>
                  </div>
                  <h2 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {res.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                    {res.summary}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold">
                    {res.readCompleted && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Read
                      </span>
                    )}
                    {res.bookmarked && (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                        <Bookmark className="h-3.5 w-3.5 fill-current" /> Bookmarked
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {activeResource && (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    {activeResource.topic} · {activeResource.clientNeedCode}
                  </span>
                  <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    {activeResource.title}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleRead(activeResource.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                      activeResource.readCompleted
                        ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200"
                        : "border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activeResource.readCompleted ? "Completed" : "Mark Read"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(activeResource.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                      activeResource.bookmarked
                        ? "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200"
                        : "border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {activeResource.bookmarked ? "Bookmarked" : "Bookmark"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCloneToNotes(activeResource)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200"
                  >
                    <CopyPlus className="h-3.5 w-3.5" />
                    Clone to Notes
                  </button>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Learning Objectives
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
                  {activeResource.learningObjectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>

              <StudyMarkdownContent markdown={activeResource.contentMarkdown} />
            </article>
          )}
        </div>
      )}
    </div>
  );
}
