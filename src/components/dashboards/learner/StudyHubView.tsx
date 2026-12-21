"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  FileText,
  Search,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  Layers,
  ShieldCheck,
  Loader2,
  Eye,
} from "lucide-react";
import { useFlexPageClasp } from "@/lib/contexts/panel/layout/utils/FlexPageClasp";
import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";
import { renderSystemSessionHeaders } from "@/lib/services/partial/helper/systemSessionHeaders";
import { STUDY_GUIDE_CATEGORIES, type StudyGuideSubject } from "@/lib/study-guide-data";
import type { NclexPathway } from "@/lib/auth/learnerAuthorization";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import {
  DocumentViewerModal,
  type StudyDocumentItem,
} from "@/components/dashboards/learner/DocumentViewerModal";

export interface StudyHubViewProps {
  pathway: NclexPathway;
}

/**
 * Pathway-scoped Learner Study Hub.
 * Combines PrepFord's curated 7-domain clinical study guides with protected backend Strata documents
 * fetched via GET /api/nexus/strata/content/document?fetchtype=relative&pathway=...
 */
export function StudyHubView({ pathway }: StudyHubViewProps) {
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const { leftWidth, rightWidth, navHeight } = useFlexPageClasp();
  const { user, loading: isUserLoading } = useCurrentSystemUser();

  const [activeTab, setActiveTab] = useState<"guides" | "documents">("guides");
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<StudyGuideSubject | null>(
    STUDY_GUIDE_CATEGORIES[0]?.subjects[0] ?? null
  );

  // Protected backend documents state
  const [documents, setDocuments] = useState<StudyDocumentItem[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [viewingDoc, setViewingDoc] = useState<StudyDocumentItem | null>(null);

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      setDocuments([]);
      setDocsError("Sign in to access protected study documents for your pathway.");
      return;
    }

    let cancelled = false;
    const loadDocuments = async () => {
      setDocsLoading(true);
      setDocsError(null);
      try {
        const res = await fetch(
          `/api/nexus/strata/content/document?fetchtype=relative&pathway=${encodeURIComponent(pathway)}`,
          {
            method: "GET",
            headers: {
              ...renderSystemSessionHeaders(),
            },
            credentials: "include",
          }
        );

        const json = await res.json().catch(() => null);
        if (cancelled) return;

        if (!res.ok) {
          throw new Error(
            json?.error || `Unable to load ${profile.displayName} documents (HTTP ${res.status}).`
          );
        }

        const rawList = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.data?.items)
            ? json.data.items
            : Array.isArray(json?.data?.documents)
              ? json.data.documents
              : [];

        setDocuments(rawList as StudyDocumentItem[]);
      } catch (err: unknown) {
        if (cancelled) return;
        setDocuments([]);
        setDocsError(
          err instanceof Error ? err.message : "Failed to load study documents."
        );
      } finally {
        if (!cancelled) setDocsLoading(false);
      }
    };

    loadDocuments();
    return () => {
      cancelled = true;
    };
  }, [pathway, user, isUserLoading, profile.displayName]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STUDY_GUIDE_CATEGORIES.filter(
      (cat) => selectedCategorySlug === "all" || cat.slug === selectedCategorySlug
    )
      .map((cat) => ({
        ...cat,
        subjects: cat.subjects.filter(
          (subj) =>
            !q ||
            subj.title.toLowerCase().includes(q) ||
            subj.summary.toLowerCase().includes(q) ||
            cat.title.toLowerCase().includes(q)
        ),
      }))
      .filter((cat) => cat.subjects.length > 0);
  }, [selectedCategorySlug, searchQuery]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((doc) => {
      const name = (doc.file_name ?? doc.fileName ?? "").toLowerCase();
      const desc = (doc.file_description ?? doc.fileDescription ?? "").toLowerCase();
      const tag = (doc.file_tag ?? "").toLowerCase();
      return name.includes(q) || desc.includes(q) || tag.includes(q);
    });
  }, [documents, searchQuery]);

  return (
    <div
      className="pt-16 transition-all duration-300 ease-in-out overflow-x-hidden"
      style={{
        marginLeft: leftWidth,
        marginRight: rightWidth,
        minHeight: `calc(100vh - ${navHeight}px)`,
        backgroundColor: "var(--content-bg)",
        color: "var(--content-text)",
      }}
      data-pathway={pathway}
    >
      <div className="mx-auto max-w-[100rem] p-3 md:p-5 space-y-5">
        {/* Header */}
        <div
          className={`rounded-2xl bg-gradient-to-br ${profile.accentGradient} p-5 text-white shadow-md`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/dashboards/${profile.dashboardSlug}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25 transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Dashboard
                </Link>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${profile.badgeClasses}`}>
                  <ShieldCheck className="h-3 w-3" />
                  {profile.displayName} Study Hub
                </span>
              </div>
              <h1 className="mt-2 text-xl md:text-2xl font-black">
                {profile.displayName} Clinical Study Hub
              </h1>
              <p className="mt-1 max-w-2xl text-xs md:text-sm text-white/85">
                Curated clinical study guides and protected {profile.displayName} documents tailored to {profile.licensureTitle} preparation.
              </p>
            </div>

            <Link
              href={`/dashboards/${profile.dashboardSlug}/vista/study/flashcards`}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow hover:bg-slate-100 transition"
            >
              <Layers className="h-4 w-4 text-emerald-600" />
              Open SM-2 Flashcards
            </Link>
          </div>
        </div>

        {/* Navigation Tabs + Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl border border-[#D6E9E3] bg-card p-1 shadow-sm dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab("guides")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === "guides"
                  ? "bg-[#0A6265] text-white"
                  : "text-[#193B42] hover:bg-[#D6E9E3]/50 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Curated Study Guides ({STUDY_GUIDE_CATEGORIES.length} Domains)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("documents")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === "documents"
                  ? "bg-[#0A6265] text-white"
                  : "text-[#193B42] hover:bg-[#D6E9E3]/50 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Protected Documents ({documents.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${profile.displayName} resources…`}
              aria-label={`Search ${profile.displayName} study resources`}
              className="w-full rounded-xl border border-[#D6E9E3] bg-card py-2 pl-9 pr-3 text-xs text-foreground shadow-sm focus:border-[#0A6265] focus:outline-none dark:border-slate-700"
            />
          </div>
        </div>

        {/* TAB 1: Curated Clinical Study Guides */}
        {activeTab === "guides" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategorySlug("all")}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  selectedCategorySlug === "all"
                    ? "bg-[#0A6265] text-white"
                    : "border border-[#D6E9E3] bg-card text-[#193B42] hover:bg-[#D6E9E3]/40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                All Domains
              </button>
              {STUDY_GUIDE_CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategorySlug(cat.slug)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    selectedCategorySlug === cat.slug
                      ? "bg-teal-700 text-white"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {cat.shortTitle}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Subject List */}
              <div className="lg:col-span-4 space-y-3">
                {filteredCategories.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                    No study guides matched your search.
                  </div>
                ) : (
                  filteredCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 text-slate-900 shadow-sm"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <h2 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                          {cat.title}
                        </h2>
                        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700">
                          {cat.badge}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {cat.subjects.map((subj) => {
                          const isSelected = selectedSubject?.id === subj.id;
                          return (
                            <button
                              key={subj.id}
                              type="button"
                              onClick={() => setSelectedSubject(subj)}
                              className={`w-full rounded-xl border p-2.5 text-left transition ${
                                isSelected
                                  ? "border-teal-600 bg-teal-50/70"
                                  : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-slate-900">
                                  {subj.title}
                                </span>
                                <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                                  {subj.readTime}
                                </span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">
                                {subj.summary}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Guide Reader */}
              <div className="lg:col-span-8">
                {selectedSubject ? (
                  <article className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6 text-slate-900 shadow-sm space-y-5">
                    <div className="border-b border-slate-200 pb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          {selectedSubject.difficulty}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {selectedSubject.readTime}
                        </span>
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
                          {profile.displayName} Context
                        </span>
                      </div>
                      <h2 className="mt-2 text-lg md:text-xl font-black text-slate-900">
                        {selectedSubject.title}
                      </h2>
                      <p className="mt-1 text-xs md:text-sm text-slate-600">
                        {selectedSubject.summary}
                      </p>
                    </div>

                    {/* Key Takeaways */}
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                      <h3 className="text-xs font-extrabold uppercase tracking-wide text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Clinical Key Takeaways
                      </h3>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-800">
                        {selectedSubject.clinicalKeyTakeaways.map((point, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Sections */}
                    <div className="space-y-4">
                      {selectedSubject.sections.map((section, idx) => (
                        <section key={idx} className="space-y-2">
                          <h3 className="text-sm md:text-base font-extrabold text-slate-900">
                            {section.heading}
                          </h3>
                          <p className="text-xs md:text-sm leading-relaxed text-slate-700">
                            {section.body}
                          </p>
                          {section.keyPoints && section.keyPoints.length > 0 && (
                            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                              {section.keyPoints.map((kp, kpIdx) => (
                                <li key={kpIdx}>{kp}</li>
                              ))}
                            </ul>
                          )}
                          {section.clinicalAlert && (
                            <div
                              className={`rounded-xl border p-3.5 text-xs ${
                                section.clinicalAlert.type === "critical"
                                  ? "border-rose-300 bg-rose-50 text-rose-950"
                                  : section.clinicalAlert.type === "pharmacology"
                                    ? "border-[#0F766E] bg-teal-50 text-[#142B4A]"
                                    : "border-amber-300 bg-amber-50 text-amber-950"
                              }`}
                            >
                              <p className="font-extrabold flex items-center gap-1.5">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                {section.clinicalAlert.title}
                              </p>
                              <p className="mt-1 leading-relaxed">{section.clinicalAlert.text}</p>
                            </div>
                          )}
                        </section>
                      ))}
                    </div>
                  </article>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    Select a clinical topic from the left to begin reading.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Protected Backend Documents */}
        {activeTab === "documents" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm">
            <div className="mb-4">
              <h2 className="text-base font-extrabold text-slate-900">
                {profile.displayName} Protected Study Documents
              </h2>
              <p className="text-xs text-slate-500">
                Served through the authenticated, pathway-isolated Castoline Strata document proxy.
              </p>
            </div>

            {docsLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                Loading protected {profile.displayName} documents…
              </div>
            ) : docsError ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-bold">Protected Documents Unavailable</p>
                <p className="mt-1">{docsError}</p>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-bold text-slate-700">
                  No backend documents published for {profile.displayName} yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Use the Curated Study Guides tab for immediate clinical review while instructor documents are uploaded to the backend.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredDocuments.map((doc) => (
                  <div
                    key={doc.guid_id ?? doc.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                          {doc.file_tag || doc.type || profile.displayName}
                        </span>
                        {doc.file_size ? (
                          <span className="text-[10px] text-slate-500">
                            {Math.max(1, Math.round(doc.file_size / 1024))} KB
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-2 text-sm font-extrabold text-slate-900 truncate">
                        {doc.file_name ?? doc.fileName ?? "Study Document"}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {doc.file_description ?? doc.fileDescription ?? "Protected pathway study resource."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingDoc(doc)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Open in Viewer
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      <DocumentViewerModal
        document={viewingDoc}
        pathwayLabel={profile.displayName}
        onClose={() => setViewingDoc(null)}
      />
    </div>
  );
}
