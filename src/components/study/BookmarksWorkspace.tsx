"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, Trash2 } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type { FrontendBookmark, PathwaySlug } from "@/lib/frontend-data/types";
import { DevSimulationBanner, EmptyState, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";

export function BookmarksWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<FrontendBookmark[]>([]);
  const [filter, setFilter] = useState<"all" | "study_resource" | "question">("all");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getFrontendDataService().listBookmarks(pathway);
      setBookmarks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load bookmarks.");
    } finally {
      setLoading(false);
    }
  }, [pathway]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRemove = async (id: string) => {
    await getFrontendDataService().removeBookmark(id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const visible = bookmarks.filter((b) => filter === "all" || b.resourceType === filter);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <ErrorState title="Unable to Load Bookmarks" description={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title={`${profile.displayName} Bookmarks & Flagged Items (Dev Mode)`}
        description="Review saved study guides and flagged examination items in one place."
      />

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
            <Bookmark className="h-3.5 w-3.5" />
            Saved Items
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Bookmarks & Flagged Questions
          </h1>
        </div>

        <div className="flex gap-2">
          {(
            [
              { id: "all", label: "All" },
              { id: "study_resource", label: "Study Guides" },
              { id: "question", label: "Flagged Questions" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                filter === f.id
                  ? "bg-[#142B4A] text-white dark:bg-teal-600"
                  : "border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      {visible.length === 0 ? (
        <EmptyState
          title="No bookmarks yet"
          description="Bookmark study resources in the Study Library or flag questions during CAT, RAT, or StandAlone drills."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0 flex-1">
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {b.category}
                </span>
                <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">{b.title}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={b.href}
                  className="inline-flex items-center gap-1 rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 dark:bg-teal-950/50 dark:text-teal-200"
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleRemove(b.id)}
                  aria-label="Remove bookmark"
                  className="rounded-xl p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
