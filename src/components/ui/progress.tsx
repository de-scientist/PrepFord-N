"use client";

import React from "react";

export function ProgressBar({
  value,
  max = 100,
  tone = "teal",
  size = "md",
  label,
  className = "",
}: {
  value: number;
  max?: number;
  tone?: "teal" | "navy" | "emerald" | "amber" | "rose";
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));

  const toneClass = {
    teal: "bg-teal-600 dark:bg-teal-500",
    navy: "bg-[#142B4A] dark:bg-sky-500",
    emerald: "bg-emerald-600 dark:bg-emerald-500",
    amber: "bg-amber-500 dark:bg-amber-400",
    rose: "bg-rose-600 dark:bg-rose-500",
  }[tone];

  const heightClass = {
    sm: "h-1.5",
    md: "h-2.5",
    lg: "h-3.5",
  }[size];

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
      className={`w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ${heightClass} ${className}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${toneClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
