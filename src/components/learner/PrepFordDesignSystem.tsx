"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Layers } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ProgressBar } from "@/components/ui/progress";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function PrepFordPageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "rounded-2xl border border-[#D6E9E3] bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900",
        className
      )}
    >
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.label}-${idx}`}>
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />}
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="font-medium transition hover:text-[#0A6265] dark:hover:text-teal-300"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-semibold text-[#193B42] dark:text-slate-200">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          {eyebrow && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D6E9E3] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0A6265] dark:bg-teal-950/60 dark:text-teal-300">
              {eyebrow}
            </span>
          )}
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#193B42] sm:text-3xl dark:text-white">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function PrepFordStatTile({
  label,
  value,
  sublabel,
  icon,
  tone = "teal",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  tone?: "teal" | "navy" | "gold" | "neutral";
}) {
  const toneClasses: Record<"teal" | "navy" | "gold" | "neutral", string> = {
    teal: "border-[#D6E9E3] bg-[#F1F6F4]/70 dark:border-teal-900/50 dark:bg-teal-950/20",
    navy: "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
    gold: "border-[#C58B43]/30 bg-[#F5EDE2]/70 dark:border-amber-900/40 dark:bg-amber-950/20",
    neutral: "border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60",
  };

  return (
    <div className={cn("rounded-2xl border p-4 shadow-2xs", toneClasses[tone])}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{label}</span>
        {icon && <span className="text-[#0A6265] dark:text-teal-400">{icon}</span>}
      </div>
      <p className="mt-2 text-2xl font-extrabold text-[#193B42] dark:text-white">{value}</p>
      {sublabel && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sublabel}</p>}
    </div>
  );
}

export interface PrepFordSubjectCardProps {
  title: string;
  description?: string | null;
  code?: string | null;
  isFeatured?: boolean;
  questionCount?: number | null;
  resourceCount?: number | null;
  masteryPercent?: number | null;
  attemptedCount?: number | null;
  passedCount?: number | null;
  primaryHref: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

/**
 * Reusable PrepFord Subject Card.
 * Never fabricates missing counts or progress; omits unavailable metrics cleanly.
 * Uses distinct, non-nested interactive links for primary and secondary actions.
 */
export function PrepFordSubjectCard({
  title,
  description,
  code,
  isFeatured,
  questionCount,
  resourceCount,
  masteryPercent,
  attemptedCount,
  passedCount,
  primaryHref,
  primaryLabel = "Practice Subject",
  secondaryHref,
  secondaryLabel = "Topics & Notes",
}: PrepFordSubjectCardProps) {
  const hasMastery = typeof masteryPercent === "number" && Number.isFinite(masteryPercent);
  const hasQuestions = typeof questionCount === "number" && questionCount > 0;
  const hasResources = typeof resourceCount === "number" && resourceCount > 0;
  const hasAttempts = typeof attemptedCount === "number" && attemptedCount > 0;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#D6E9E3] bg-white p-5 shadow-2xs transition hover:border-[#0A6265]/50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-500/40">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {isFeatured && (
              <span className="inline-flex items-center rounded-full bg-[#C58B43]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#9A6623] dark:bg-amber-900/40 dark:text-amber-200">
                High-Yield
              </span>
            )}
            {code && (
              <span className="inline-flex items-center rounded-full bg-[#F1F6F4] px-2.5 py-0.5 text-[11px] font-bold text-[#0A6265] dark:bg-slate-800 dark:text-teal-300">
                {code}
              </span>
            )}
          </div>
          {hasAttempts && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              {passedCount ? `${passedCount}/${attemptedCount} Passed` : `${attemptedCount} Attempted`}
            </span>
          )}
        </div>

        <h3 className="mt-3 text-base font-bold text-[#193B42] dark:text-white">{title}</h3>
        {description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {description}
          </p>
        )}

        {(hasQuestions || hasResources) && (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            {hasQuestions && (
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-[#0A6265] dark:text-teal-400" aria-hidden="true" />
                {questionCount} Questions
              </span>
            )}
            {hasResources && (
              <span className="inline-flex items-center gap-1">
                <BookOpen className="h-3.5 w-3.5 text-[#0A6265] dark:text-teal-400" aria-hidden="true" />
                {resourceCount} Resources
              </span>
            )}
          </div>
        )}

        {hasMastery && (
          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">Mastery</span>
              <span className="font-bold text-[#0A6265] dark:text-teal-300">{Math.round(masteryPercent!)}%</span>
            </div>
            <ProgressBar value={Math.round(masteryPercent!)} />
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Link
          href={primaryHref}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0A6265] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#193B42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A6265] focus-visible:ring-offset-2"
        >
          {primaryLabel}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        {secondaryHref && (
          <Link
            href={secondaryHref}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-[#F1F6F4] px-3 py-2 text-xs font-bold text-[#193B42] transition hover:bg-[#D6E9E3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A6265] focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {secondaryLabel}
          </Link>
        )}
      </div>
    </article>
  );
}
