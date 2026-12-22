"use client";

import React from "react";
import Link from "next/link";
import { Lock, Sparkles, ArrowRight, BookOpen } from "lucide-react";
import { FREE_ACCESS_QUESTION_LIMIT } from "@/lib/learner/freeAccessEntitlement";

export function FreeAccessBanner({
  pathwaySlug,
  pathwayLabel,
  visibleQuestions,
  totalExamQuestions,
  remainingQuestions,
  usedQuestions,
}: {
  pathwaySlug: "nclex-rn" | "nclex-pn";
  pathwayLabel: string;
  visibleQuestions: number;
  totalExamQuestions: number;
  remainingQuestions: number | null;
  usedQuestions?: number | null;
}) {
  const displayRemaining = remainingQuestions ?? visibleQuestions;
  const usedSuffix =
    typeof usedQuestions === "number" && usedQuestions > 0
      ? ` (${usedQuestions} of ${FREE_ACCESS_QUESTION_LIMIT} used)`
      : "";
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-4xl mb-3 mt-2 px-4 py-2.5 rounded-xl border border-[#0A6265]/25 bg-[#F1F6F4] dark:bg-slate-900/80 dark:border-teal-700/40 flex flex-wrap items-center justify-between gap-2 text-xs"
    >
      <div className="flex items-center gap-2 text-[#193B42] dark:text-slate-100">
        <Sparkles className="h-4 w-4 text-[#0A6265] dark:text-teal-400 shrink-0" />
        <span>
          <strong>Free Access ({pathwayLabel}):</strong>{" "}
          <strong>{displayRemaining}</strong> of{" "}
          <strong>{FREE_ACCESS_QUESTION_LIMIT}</strong> free questions available
          {usedSuffix}
          {totalExamQuestions > visibleQuestions
            ? ` (full exam has ${totalExamQuestions} questions)`
            : ""}
          .
        </span>
      </div>
      <Link
        href={`/dashboards/${pathwaySlug}/vista/subscriptions/items`}
        className="inline-flex items-center gap-1 font-bold text-[#0A6265] dark:text-teal-300 hover:underline shrink-0"
      >
        Upgrade for Full Access <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export function FreeAccessExhaustedCard({
  pathwaySlug,
  pathwayLabel,
  examTitle,
  hasZeroProvisionedQuestions,
}: {
  pathwaySlug: "nclex-rn" | "nclex-pn";
  pathwayLabel: string;
  examTitle?: string;
  hasZeroProvisionedQuestions?: boolean;
}) {
  return (
    <div
      className="min-h-screen flex items-start justify-center pt-16 px-4 pb-24"
      style={{
        backgroundColor: "var(--exam-content-bg)",
        color: "var(--exam-content-text)",
      }}
    >
      <div className="max-w-lg w-full rounded-2xl border border-[#C58B43]/40 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-lg text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5EDE2] text-[#C58B43]">
          <Lock className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0A6265] dark:text-teal-400">
            {pathwayLabel} • Free Access
          </p>
          <h1 className="text-lg font-extrabold text-[#193B42] dark:text-white">
            {hasZeroProvisionedQuestions
              ? "No Questions Available for This Assessment"
              : `Free ${FREE_ACCESS_QUESTION_LIMIT}-Question Allowance Reached`}
          </h1>
          {examTitle && (
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {examTitle}
            </p>
          )}
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {hasZeroProvisionedQuestions
            ? `The backend did not return any questions for this ${pathwayLabel} assessment. Your ${pathwayLabel} Free Access allowance has not been exhausted—please choose another ${pathwayLabel} exam or view subscription plans for full library access.`
            : `You have used your ${FREE_ACCESS_QUESTION_LIMIT}-question Free Access allowance for ${pathwayLabel}. Subscribe to continue attempting this assessment and unlock full Review and Tutor modes.`}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href={`/dashboards/${pathwaySlug}/vista/subscriptions/items`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A6265] hover:bg-[#193B42] px-5 py-2.5 text-sm font-bold text-white transition"
          >
            View {pathwayLabel} Plans <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={`/dashboards/${pathwaySlug}/vista/assessment/exams/distinct/overview`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
          >
            <BookOpen className="h-4 w-4" /> Browse {pathwayLabel} Exams
          </Link>
        </div>
      </div>
    </div>
  );
}
