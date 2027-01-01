"use client";

import React from "react";
import { Clock, Eye, EyeOff, PauseCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  formatCountdownTime,
  formatElapsedTime,
  getTimerStatus,
} from "./examThemeTokens";

export interface ExamTimerProps {
  seconds: number;
  totalSeconds?: number;
  variant?: "countdown" | "elapsed";
  timeUp?: boolean;
  timeWarning?: boolean;
  paused?: boolean;
  hidden?: boolean;
  onToggleHidden?: () => void;
  className?: string;
}

/**
 * Integrated PrepFord Examination Timer.
 * Uses calm PrepFord styling during normal operation, shifting to warning (gold/amber)
 * and critical (semantic red) only when justified by remaining time.
 */
export function ExamTimer({
  seconds,
  totalSeconds = 0,
  variant = "countdown",
  timeUp = false,
  timeWarning = false,
  paused = false,
  hidden = false,
  onToggleHidden,
  className,
}: ExamTimerProps) {
  const status =
    variant === "countdown"
      ? getTimerStatus(seconds, totalSeconds, { timeUp, timeWarning })
      : "normal";

  const formatted =
    variant === "countdown"
      ? timeUp
        ? "00:00"
        : formatCountdownTime(seconds)
      : formatElapsedTime(seconds);

  const statusClasses =
    paused
      ? "bg-[#F4DCAE]/50 border-[#C79C5E]/70 text-[#12353B] dark:bg-amber-950/40 dark:border-[#C79C5E]/50 dark:text-[#F4DCAE]"
      : status === "critical"
        ? "bg-red-50 border-red-300 text-red-700 dark:bg-red-950/50 dark:border-red-700 dark:text-red-300"
        : status === "warning"
          ? "bg-[#F4DCAE]/50 border-[#C79C5E] text-[#7C4A03] dark:bg-amber-950/40 dark:border-[#C79C5E]/60 dark:text-[#F4DCAE]"
          : "bg-[#FBF9F4] border-[#478684]/30 text-[#12353B] dark:bg-slate-800/90 dark:border-slate-700 dark:text-slate-100";

  const iconColor =
    paused
      ? "text-[#C79C5E]"
      : status === "critical"
        ? "text-red-600 dark:text-red-400"
        : status === "warning"
          ? "text-[#C79C5E]"
          : "text-[#245558] dark:text-[#478684]";

  const srLabel =
    variant === "countdown"
      ? timeUp
        ? "Examination time has expired"
        : `Examination time remaining: ${formatted}${paused ? " (Paused)" : ""}`
      : `Elapsed examination time: ${formatted}`;

  const content = (
    <>
      {paused ? (
        <PauseCircle className={cn("h-3.5 w-3.5 shrink-0", iconColor)} aria-hidden="true" />
      ) : (
        <Clock className={cn("h-3.5 w-3.5 shrink-0", iconColor)} aria-hidden="true" />
      )}
      <span className="hidden lg:inline text-[10px] font-bold uppercase tracking-wider opacity-70">
        {paused ? "Paused" : variant === "countdown" ? "Time" : "Elapsed"}
      </span>
      <span
        className={cn(
          "font-bold tabular-nums tracking-tight text-xs sm:text-sm",
          status === "critical" && "font-extrabold"
        )}
      >
        {hidden ? "Hidden" : timeUp ? "Time's Up" : formatted}
      </span>
      {onToggleHidden && (
        <span className="ml-0.5 opacity-60" aria-hidden="true">
          {hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
        </span>
      )}
    </>
  );

  if (onToggleHidden) {
    return (
      <button
        type="button"
        onClick={onToggleHidden}
        aria-label={hidden ? "Show examination timer" : `${srLabel}. Click to hide timer`}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#245558]",
          statusClasses,
          className
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      role="timer"
      aria-label={srLabel}
      data-timer-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 transition-colors whitespace-nowrap",
        statusClasses,
        className
      )}
    >
      {content}
    </div>
  );
}
