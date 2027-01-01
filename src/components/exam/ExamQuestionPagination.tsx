"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { EXAM_BUTTON_VARIANTS } from "./examThemeTokens";

export interface ExamQuestionPaginationProps {
  current: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onJump: (index: number) => void;
  getQuestionTooltip?: (page: number) => string;
  isAnswered?: (page: number) => boolean;
  lastAction?: { label: string; onClick: () => void } | null;
  onSubmit?: () => void;
}

/**
 * Responsive PrepFord question pagination bar.
 * Establishes clear visual hierarchy: Secondary Previous, Primary Next, and numbered item pills.
 */
export function ExamQuestionPagination({
  current,
  total,
  onPrev,
  onNext,
  onJump,
  getQuestionTooltip,
  isAnswered,
  lastAction,
  onSubmit,
}: ExamQuestionPaginationProps) {
  const MAX_DOTS = 7;
  const isLast = current === total;

  const getVisiblePages = () => {
    if (total <= MAX_DOTS) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    let start = Math.max(1, current - 3);
    let end = start + MAX_DOTS - 1;
    if (end > total) {
      end = total;
      start = total - MAX_DOTS + 1;
    }
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  };

  const visiblePages = getVisiblePages();

  return (
    <nav
      aria-label="Question pagination"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 mt-6 border-t border-[#478684]/20"
    >
      <button
        type="button"
        onClick={onPrev}
        disabled={current <= 1}
        aria-label="Previous question"
        className={`${EXAM_BUTTON_VARIANTS.secondary} px-3.5 py-2 text-xs sm:text-sm min-h-[38px]`}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Previous</span>
      </button>

      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full py-1">
        {visiblePages[0] > 1 && (
          <>
            <button
              type="button"
              onClick={() => onJump(1)}
              aria-label="Go to question 1"
              className="h-7 min-w-[28px] px-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#FBF9F4] hover:text-[#245558] transition"
            >
              1
            </button>
            {visiblePages[0] > 2 && (
              <span className="text-xs text-slate-400 px-0.5" aria-hidden="true">
                …
              </span>
            )}
          </>
        )}

        {visiblePages.map((page) => {
          const active = page === current;
          const answered = isAnswered ? isAnswered(page) : false;
          const tooltip = getQuestionTooltip ? getQuestionTooltip(page) : undefined;

          return (
            <button
              key={page}
              type="button"
              onClick={() => onJump(page)}
              title={tooltip}
              aria-label={`Question ${page}${answered ? " (answered)" : ""}`}
              aria-current={active ? "page" : undefined}
              className={`flex items-center justify-center rounded-full font-bold tabular-nums transition-all cursor-pointer shrink-0 ${
                active
                  ? "h-8 w-8 bg-[#245558] text-white text-xs shadow-sm ring-2 ring-[#478684]/30"
                  : answered
                    ? "h-7 w-7 bg-[#478684]/20 text-[#12353B] dark:bg-[#478684]/30 dark:text-[#F4DCAE] text-[11px] hover:bg-[#478684]/35"
                    : "h-7 w-7 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] hover:bg-[#FBF9F4] hover:text-[#245558]"
              }`}
            >
              {page}
            </button>
          );
        })}

        {visiblePages[visiblePages.length - 1] < total && (
          <>
            {visiblePages[visiblePages.length - 1] < total - 1 && (
              <span className="text-xs text-slate-400 px-0.5" aria-hidden="true">
                …
              </span>
            )}
            <button
              type="button"
              onClick={() => onJump(total)}
              aria-label={`Go to question ${total}`}
              className="h-7 min-w-[28px] px-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#FBF9F4] hover:text-[#245558] transition"
            >
              {total}
            </button>
          </>
        )}
      </div>

      {isLast && lastAction ? (
        <button
          type="button"
          onClick={lastAction.onClick}
          className={`${EXAM_BUTTON_VARIANTS.warning} px-4 py-2 text-xs sm:text-sm min-h-[38px]`}
        >
          <span>{lastAction.label}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : isLast ? (
        <button
          type="button"
          onClick={onSubmit ?? (() => window.dispatchEvent(new CustomEvent("exam:submit")))}
          className={`${EXAM_BUTTON_VARIANTS.primary} px-4 py-2 text-xs sm:text-sm min-h-[38px]`}
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Submit</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onNext}
          disabled={current >= total}
          aria-label="Next question"
          className={`${EXAM_BUTTON_VARIANTS.primary} px-4 py-2 text-xs sm:text-sm min-h-[38px]`}
        >
          <span>Next</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </nav>
  );
}
