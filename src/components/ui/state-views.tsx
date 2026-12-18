"use client";

import React from "react";
import { AlertTriangle, FlaskConical, Inbox, RotateCcw } from "lucide-react";
import { getFrontendDataService } from "@/lib/frontend-data/service";

export function DevSimulationBanner({
  title = "Local Development Preview",
  description = "Running against local development fixtures. Production learners connect to live backend services.",
  onReset,
}: {
  title?: string;
  description?: string;
  onReset?: () => void;
}) {
  if (process.env.NODE_ENV === "production" || !getFrontendDataService().isSimulated) {
    return null;
  }

  return (
    <div
      role="status"
      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100"
    >
      <div className="flex items-start gap-2.5">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <div className="text-xs sm:text-sm">
          <span className="font-semibold">{title}: </span>
          <span className="opacity-90">{description}</span>
        </div>
      </div>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex shrink-0 items-center gap-1.5 self-start sm:self-center rounded-lg border border-amber-400/70 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-white dark:border-amber-500/40 dark:bg-amber-900/40 dark:text-amber-100 dark:hover:bg-amber-900/70"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/40">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load this section",
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-10 text-center dark:border-rose-900/60 dark:bg-rose-950/30"
    >
      <AlertTriangle className="mb-2.5 h-8 w-8 text-rose-600 dark:text-rose-400" />
      <h3 className="text-base font-semibold text-rose-900 dark:text-rose-100">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-rose-700 dark:text-rose-300">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
        >
          <RotateCcw className="h-4 w-4" />
          Try Again
        </button>
      )}
    </div>
  );
}

export function LoadingCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-12 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70"
        />
      ))}
    </div>
  );
}
