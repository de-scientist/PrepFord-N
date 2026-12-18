"use client";

import React from "react";
import type { ClientNeedPerformance } from "@/lib/learner/clinicalPathway";

export interface ClientNeedsBreakdownProps {
  pathwayLabel: string;
  items: ClientNeedPerformance[];
  onPracticeWeakArea?: () => void;
}

/**
 * Displays clinically differentiated NCSBN Client-Needs performance for NCLEX-RN or NCLEX-PN.
 * Strictly distinguishes unassessed categories ("Not yet assessed") from 0% performance.
 */
export function ClientNeedsBreakdown({
  pathwayLabel,
  items,
  onPracticeWeakArea,
}: ClientNeedsBreakdownProps) {
  const assessedCount = items.filter((item) => item.averageScore !== null).length;

  return (
    <section
      aria-label={`${pathwayLabel} Client Needs Breakdown`}
      className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5 text-slate-900 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm md:text-base font-extrabold text-slate-900">
            {pathwayLabel} Client-Needs Performance
          </h2>
          <p className="text-[11px] text-slate-500">
            {assessedCount > 0
              ? `${assessedCount} of ${items.length} NCSBN clinical categories have observed exam data.`
              : `No ${pathwayLabel} exam results mapped yet. Complete practice exams to populate category scores.`}
          </p>
        </div>

        {onPracticeWeakArea && (
          <button
            type="button"
            onClick={onPracticeWeakArea}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 transition"
          >
            Build Targeted Test
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((item) => {
          const isUnassessed = item.averageScore === null;
          const barColor =
            item.status === "proficient"
              ? "from-emerald-500 to-teal-500"
              : item.status === "developing"
                ? "from-amber-400 to-orange-500"
                : "from-rose-500 to-red-600";

          return (
            <div
              key={item.code}
              className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 transition hover:border-slate-300"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                      {item.code}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {item.ncsbnWeight}
                    </span>
                  </div>
                  <h3 className="mt-1 truncate text-xs font-extrabold text-slate-900">
                    {item.name}
                  </h3>
                </div>

                <div className="shrink-0 text-right">
                  {isUnassessed ? (
                    <span className="inline-block rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Not yet assessed
                    </span>
                  ) : (
                    <div>
                      <span className="text-sm font-black text-slate-900">
                        {item.averageScore}%
                      </span>
                      <span className="block text-[10px] text-slate-500">
                        {item.attempts} attempt{item.attempts === 1 ? "" : "s"}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">
                {item.clinicalFocus}
              </p>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                {!isUnassessed && (
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                    style={{ width: `${Math.max(0, Math.min(100, item.averageScore ?? 0))}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
