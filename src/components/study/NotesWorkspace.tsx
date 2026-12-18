"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Archive, FileText, Pin, Plus, Search, Star, Trash2 } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type { FrontendStudyNote, PathwaySlug } from "@/lib/frontend-data/types";
import { DevSimulationBanner, EmptyState, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";

export function NotesWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<FrontendStudyNote[]>([]);
  const [tab, setTab] = useState<"all" | "pinned" | "favourites" | "archived">("all");
  const [search, setSearch] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("General Clinical Notes");
  const [content, setContent] = useState("");

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getFrontendDataService().listNotes(pathway);
      setNotes(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load notes.");
    } finally {
      setLoading(false);
    }
  }, [pathway]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (tab === "archived") {
        if (!n.isArchived) return false;
      } else {
        if (n.isArchived) return false;
        if (tab === "pinned" && !n.isPinned) return false;
        if (tab === "favourites" && !n.isFavourite) return false;
      }
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q) &&
        !n.folder.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notes, tab, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    await getFrontendDataService().saveNote({
      id: editingId ?? undefined,
      pathway,
      title,
      folder,
      content,
    });
    setEditingId(null);
    setTitle("");
    setContent("");
    await loadNotes();
  };

  const handleToggleFlag = async (
    note: FrontendStudyNote,
    field: "isPinned" | "isFavourite" | "isArchived"
  ) => {
    await getFrontendDataService().saveNote({
      ...note,
      [field]: !note[field],
    });
    await loadNotes();
  };

  const handleDelete = async (id: string) => {
    await getFrontendDataService().deleteNote(id);
    if (editingId === id) {
      setEditingId(null);
      setTitle("");
      setContent("");
    }
    await loadNotes();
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
        <ErrorState title="Unable to Load Notes" description={error} onRetry={loadNotes} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title={`${profile.displayName} Clinical Study Notes (Dev Mode)`}
        description="Create, pin, favourite, archive, and search your clinical study notes locally."
      />

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
            <FileText className="h-3.5 w-3.5" />
            Study Studio — Notes Manager
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Personal Clinical Notes
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "pinned", "favourites", "archived"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize ${
                tab === t
                  ? "bg-[#142B4A] text-white dark:bg-teal-600"
                  : "border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Editor Panel */}
        <form
          onSubmit={handleSave}
          className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {editingId ? "Edit Clinical Note" : "New Clinical Note"}
          </h2>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="Folder (e.g., Pharmacology)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <textarea
            rows={6}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write clinical pearls, lab cutoffs, or remediation notes..."
            className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-600"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingId ? "Update Note" : "Save Note"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTitle("");
                  setContent("");
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Notes List */}
        <div className="space-y-4 lg:col-span-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes by title, folder, or keyword..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-800 dark:bg-slate-900"
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No notes in this view"
              description="Create a clinical note on the left or clone a study guide from the Study Library."
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {n.folder}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                        {n.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Pin note"
                        onClick={() => handleToggleFlag(n, "isPinned")}
                        className={`rounded-lg p-1.5 ${
                          n.isPinned ? "bg-teal-100 text-teal-800" : "text-slate-400 hover:bg-slate-100"
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Favourite note"
                        onClick={() => handleToggleFlag(n, "isFavourite")}
                        className={`rounded-lg p-1.5 ${
                          n.isFavourite ? "bg-amber-100 text-amber-700" : "text-slate-400 hover:bg-slate-100"
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Archive note"
                        onClick={() => handleToggleFlag(n, "isArchived")}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(n.id);
                          setTitle(n.title);
                          setFolder(n.folder);
                          setContent(n.content);
                        }}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label="Delete note"
                        onClick={() => handleDelete(n.id)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {n.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
