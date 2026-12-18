"use client";

import React, { useEffect, useState, useCallback } from "react";
import { CheckCircle2, Clock, PlaySquare, Search } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type { FrontendVideoLecture, PathwaySlug } from "@/lib/frontend-data/types";
import { DevSimulationBanner, EmptyState, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";
import { ProgressBar } from "@/components/ui/progress";

export function VideosWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [videos, setVideos] = useState<FrontendVideoLecture[]>([]);
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const loadVideos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const v = await getFrontendDataService().listVideos(pathway);
      setVideos(v);
      setActiveId((prev) => prev ?? v[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load video lectures.");
    } finally {
      setLoading(false);
    }
  }, [pathway]);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  const filtered = videos.filter((v) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      v.title.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q) ||
      v.instructor.toLowerCase().includes(q)
    );
  });

  const active = filtered.find((v) => v.id === activeId) ?? filtered[0] ?? null;

  const handleSetProgress = async (id: string, pct: number) => {
    const updated = await getFrontendDataService().updateVideoProgress(id, pct);
    setVideos((prev) => prev.map((v) => (v.id === id ? updated : v)));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <ErrorState title="Unable to Load Video Lectures" description={error} onRetry={loadVideos} />
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <EmptyState
          title={`No ${profile.displayName} Video Lectures Provisioned`}
          description="No backend-provisioned video lectures are available for this pathway yet."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title={`${profile.displayName} Clinical Video Library (Dev Mode)`}
        description="Filter clinical lectures by topic, review key takeaways, and update completion progress locally."
      />

      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <PlaySquare className="h-3.5 w-3.5" />
            Clinical Lectures
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {profile.displayName} Video Library
          </h1>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lectures..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-800 dark:bg-slate-900"
          />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3">
          {filtered.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setActiveId(v.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                active?.id === v.id
                  ? "border-teal-600 bg-teal-50/50 ring-1 ring-teal-600 dark:border-teal-400 dark:bg-teal-950/30"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-teal-700 dark:text-teal-400">{v.category}</span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Clock className="h-3 w-3" /> {v.durationMinutes}m
                </span>
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">{v.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">{v.instructor}</p>
              <ProgressBar
                value={v.progressPercent}
                tone={v.completed ? "emerald" : "teal"}
                size="sm"
                className="mt-2.5"
              />
            </button>
          ))}
        </div>

        {active && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex aspect-video flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#142B4A] to-[#0F766E] p-6 text-center text-white">
              <PlaySquare className="h-12 w-12 opacity-90" />
              <p className="mt-3 text-lg font-bold">{active.title}</p>
              <p className="mt-1 text-xs opacity-85">
                {active.instructor} · {active.durationMinutes} minutes · Interactive Lecture Preview
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Watch Progress: {active.progressPercent}%
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleSetProgress(active.id, 50)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Mark 50%
                </button>
                <button
                  type="button"
                  onClick={() => handleSetProgress(active.id, 100)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Completed
                </button>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-700 dark:text-slate-300">{active.description}</p>

            <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Clinical Key Takeaways
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
                {active.keyTakeaways.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
