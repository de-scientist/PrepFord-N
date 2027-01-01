"use client";

import React from "react";
import { cn } from "@/lib/utils/cn";

export function ExamPathwayBadge({
  pathwayLabel,
  className,
}: {
  pathwayLabel: "NCLEX-RN" | "NCLEX-PN";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide leading-none border",
        pathwayLabel === "NCLEX-RN"
          ? "bg-[#245558]/10 text-[#245558] border-[#245558]/25 dark:bg-[#478684]/20 dark:text-[#F4DCAE] dark:border-[#478684]/40"
          : "bg-[#F4DCAE]/65 text-[#12353B] border-[#C79C5E]/45 dark:bg-[#C79C5E]/20 dark:text-[#F4DCAE] dark:border-[#C79C5E]/40",
        className
      )}
    >
      {pathwayLabel}
    </span>
  );
}

export function ExamModeBadge({
  mode,
  className,
}: {
  mode?: string | null;
  className?: string;
}) {
  const normalized = (mode ?? "Exam").trim().toLowerCase();
  const label =
    normalized === "review"
      ? "Review Mode"
      : normalized === "tutor"
        ? "Tutor Mode"
        : normalized === "practice"
          ? "Practice Mode"
          : "Exam Session";

  const tone =
    normalized === "review"
      ? "bg-[#478684]/15 text-[#12353B] border-[#478684]/35 dark:bg-[#478684]/20 dark:text-[#F4DCAE]"
      : normalized === "tutor"
        ? "bg-[#F4DCAE]/60 text-[#12353B] border-[#C79C5E]/45 dark:bg-[#C79C5E]/20 dark:text-[#F4DCAE]"
        : "bg-[#245558]/10 text-[#245558] border-[#245558]/25 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider leading-none",
        tone,
        className
      )}
    >
      {label}
    </span>
  );
}
