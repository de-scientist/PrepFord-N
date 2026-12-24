"use client";

import React, { useMemo, useState } from "react";
import { Bookmark, CheckCircle2, Printer, Search, Sparkles } from "lucide-react";
import { STUDY_GUIDE_CATEGORIES } from "@/lib/study-guide-data";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { pathwayFromSlug } from "@/lib/frontend-data/service";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import { PrepFordPageHeader } from "@/components/learner/PrepFordDesignSystem";
import { EmptyState } from "@/components/ui/state-views";

export function CheatSheetsWorkspace({
  pathwaySlug,
}: {
  pathwaySlug: PathwaySlug;
}) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const base = `/dashboards/${pathwaySlug}`;

  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [bookmarkedSlugs, setBookmarkedSlugs] = useState<string[]>([]);
  const [reviewedSlugs, setReviewedSlugs] = useState<string[]>([]);
  const [activeSlug, setActiveSlug] = useState<string>(
    STUDY_GUIDE_CATEGORIES[0]?.subjects[0]?.slug ?? ""
  );

  const allSheets = useMemo(() => {
    return STUDY_GUIDE_CATEGORIES.flatMap((cat) =>
      cat.subjects.map((subj) => ({
        categorySlug: cat.slug,
        categoryTitle: cat.title,
        ...subj,
      }))
    );
  }, []);

  const filteredSheets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allSheets.filter((s) => {
      if (selectedCategory !== "ALL" && s.categorySlug !== selectedCategory) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.categoryTitle.toLowerCase().includes(q) ||
        s.clinicalKeyTakeaways.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allSheets, selectedCategory, search]);

  const activeSheet =
    filteredSheets.find((s) => s.slug === activeSlug) ?? filteredSheets[0] ?? null;

  const toggleBookmark = (slug: string) => {
    setBookmarkedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]
    );
  };

  const toggleReviewed = (slug: string) => {
    setReviewedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <PrepFordPageHeader
        eyebrow={`${profile.shortLabel} High-Yield Reference`}
        title={`${profile.displayName} Clinical Cheat Sheets`}
        description="Rapid-review clinical summaries, priority nursing alerts, and pharmacology pearls curated for focused exam revision."
        breadcrumbs={[
          { label: "Dashboard", href: base },
          { label: "Study Library", href: `${base}/vista/study/hub` },
          { label: "Cheat Sheets" },
        ]}
        actions={
          <button
            type="button"
            onClick={() => typeof window !== "undefined" && window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F1F6F4] px-3.5 py-2 text-xs font-bold text-[#193B42] hover:bg-[#D6E9E3] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 cursor-pointer print:hidden"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Active Sheet
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#D6E9E3] bg-[#F1F6F4]/70 p-3 dark:border-slate-800 dark:bg-slate-900/60 print:hidden">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cheat sheets, alerts, or medications..."
            aria-label="Search cheat sheets"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A6265] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <select
          aria-label="Filter cheat sheets by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="ALL">All Categories ({allSheets.length})</option>
          {STUDY_GUIDE_CATEGORIES.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.shortTitle}
            </option>
          ))}
        </select>
      </div>

      {filteredSheets.length === 0 ? (
        <EmptyState
          title="No Matching Cheat Sheets"
          description="Try clearing your search or selecting All Categories."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-2.5 print:hidden">
            {filteredSheets.map((sheet) => {
              const isSelected = activeSheet?.slug === sheet.slug;
              const isReviewed = reviewedSlugs.includes(sheet.slug);
              return (
                <button
                  key={sheet.slug}
                  type="button"
                  onClick={() => setActiveSlug(sheet.slug)}
                  className={`w-full rounded-2xl border p-4 text-left transition cursor-pointer ${
                    isSelected
                      ? "border-[#0A6265] bg-[#F1F6F4] ring-1 ring-[#0A6265] dark:border-teal-400 dark:bg-teal-950/30"
                      : "border-slate-200 bg-white hover:border-[#0A6265]/40 dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[#0A6265] dark:text-teal-300">{sheet.categoryTitle}</span>
                    {isReviewed && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Reviewed
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[#193B42] dark:text-white">
                    {sheet.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {sheet.difficulty} · {sheet.readTime}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-2">
            {activeSheet && (
              <article className="rounded-3xl border border-[#D6E9E3] bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0A6265] dark:text-teal-300">
                      {activeSheet.categoryTitle} · {activeSheet.difficulty}
                    </span>
                    <h2 className="mt-1 text-xl font-extrabold text-[#193B42] dark:text-white">
                      {activeSheet.title}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(activeSheet.slug)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        bookmarkedSlugs.includes(activeSheet.slug)
                          ? "border-[#C58B43] bg-[#F5EDE2] text-[#8A5A1E]"
                          : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      {bookmarkedSlugs.includes(activeSheet.slug) ? "Saved" : "Bookmark"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleReviewed(activeSheet.slug)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        reviewedSlugs.includes(activeSheet.slug)
                          ? "bg-emerald-600 text-white"
                          : "bg-[#0A6265] text-white hover:bg-[#193B42]"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {reviewedSlugs.includes(activeSheet.slug) ? "Reviewed" : "Mark Reviewed"}
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {activeSheet.summary}
                </p>

                <div className="mt-5 rounded-2xl border border-[#D6E9E3] bg-[#F1F6F4]/80 p-4 dark:border-teal-900/50 dark:bg-teal-950/20">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0A6265] dark:text-teal-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    High-Yield Clinical Takeaways
                  </h3>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[#193B42] dark:text-slate-200">
                    {activeSheet.clinicalKeyTakeaways.map((point, idx) => (
                      <li key={idx}>{point}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 space-y-5">
                  {activeSheet.sections.map((sec) => (
                    <section key={sec.heading} className="space-y-2">
                      <h3 className="text-base font-bold text-[#193B42] dark:text-white">
                        {sec.heading}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {sec.body}
                      </p>
                      {sec.keyPoints && sec.keyPoints.length > 0 && (
                        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
                          {sec.keyPoints.map((kp, i) => (
                            <li key={i}>{kp}</li>
                          ))}
                        </ul>
                      )}
                      {sec.clinicalAlert && (
                        <div className="rounded-xl border border-[#C58B43]/40 bg-[#F5EDE2]/70 p-3.5 text-xs text-[#193B42] dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
                          <p className="font-bold text-[#8A5A1E] dark:text-amber-300">
                            {sec.clinicalAlert.title}
                          </p>
                          <p className="mt-1 leading-relaxed">{sec.clinicalAlert.text}</p>
                        </div>
                      )}
                    </section>
                  ))}
                </div>
              </article>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
