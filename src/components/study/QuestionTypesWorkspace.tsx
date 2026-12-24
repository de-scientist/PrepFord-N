"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckSquare, Grid, Highlighter, ListOrdered, MousePointerClick, SlidersHorizontal } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { pathwayFromSlug } from "@/lib/frontend-data/service";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import { PrepFordPageHeader } from "@/components/learner/PrepFordDesignSystem";

interface SupportedQuestionTypeInfo {
  id: string;
  name: string;
  category: "Traditional" | "Next Gen (NGN)";
  description: string;
  strategy: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SUPPORTED_QUESTION_TYPES: SupportedQuestionTypeInfo[] = [
  {
    id: "single-choice",
    name: "Multiple Choice (Single Best Answer)",
    category: "Traditional",
    description: "Select the single highest-priority nursing action, assessment finding, or teaching point.",
    strategy: "Apply ABCs (Airway, Breathing, Circulation), Maslow, and safety before selecting.",
    icon: MousePointerClick,
  },
  {
    id: "multiple-select",
    name: "Multiple Response (SATA)",
    category: "Next Gen (NGN)",
    description: "Select all options that accurately apply to the clinical scenario; supports +/- partial credit.",
    strategy: "Evaluate each option independently as True/False against the client's current status.",
    icon: CheckSquare,
  },
  {
    id: "matrix",
    name: "Matrix / Grid (Single & Multiple Select)",
    category: "Next Gen (NGN)",
    description: "Classify findings across rows and columns (e.g., Indicated vs. Contraindicated).",
    strategy: "Read one row at a time and verify alignment with the client's vital signs and labs.",
    icon: Grid,
  },
  {
    id: "highlight",
    name: "Highlight Text / Clinical Cues",
    category: "Next Gen (NGN)",
    description: "Identify and highlight pertinent abnormal cues directly within the nurse's notes or EHR.",
    strategy: "Select only clinically significant findings that require follow-up or indicate deterioration.",
    icon: Highlighter,
  },
  {
    id: "blank-select",
    name: "Drop-Down / Cloze & Fill-in-the-Blank",
    category: "Next Gen (NGN)",
    description: "Complete clinical reasoning statements by selecting or entering exact values/interventions.",
    strategy: "Check cause-and-effect consistency across every blank in the sentence.",
    icon: SlidersHorizontal,
  },
  {
    id: "ordering",
    name: "Ordered Response / Drag-and-Drop",
    category: "Next Gen (NGN)",
    description: "Sequence clinical steps (e.g., sterile dressing change, emergency triage) in exact order.",
    strategy: "Anchor the first safety step and final verification step before arranging middle actions.",
    icon: ListOrdered,
  },
];

export function QuestionTypesWorkspace({
  pathwaySlug,
}: {
  pathwaySlug: PathwaySlug;
}) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const base = `/dashboards/${pathwaySlug}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <PrepFordPageHeader
        eyebrow={`${profile.shortLabel} Item Formats`}
        title="Study by Question Type"
        description="Explore the verified Traditional and Next Generation (NGN) item formats supported in PrepFord's exam engine, along with clinical test-taking strategies."
        breadcrumbs={[
          { label: "Dashboard", href: base },
          { label: "Study Library", href: `${base}/vista/study/hub` },
          { label: "Question Types" },
        ]}
        actions={
          <Link
            href={`${base}/vista/assessment/standalone`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A6265] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#193B42]"
          >
            Open StandAlone Practice
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SUPPORTED_QUESTION_TYPES.map((qt) => {
          const Icon = qt.icon;
          return (
            <article
              key={qt.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D6E9E3] bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6E9E3]/70 px-2.5 py-0.5 text-[11px] font-bold text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    {qt.category}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold text-[#193B42] dark:text-white">
                  {qt.name}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {qt.description}
                </p>
                <div className="mt-3 rounded-xl bg-[#F1F6F4] p-3 text-xs text-[#193B42] dark:bg-slate-800 dark:text-slate-200">
                  <span className="font-bold text-[#0A6265] dark:text-teal-300">Strategy: </span>
                  {qt.strategy}
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                <Link
                  href={`${base}/vista/assessment/exams/distinct/overview`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0A6265] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#193B42]"
                >
                  Practice in Exam Catalog
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
