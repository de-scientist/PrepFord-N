"use client";

import React, { useCallback, useRef, useState } from "react";

export interface ExamProgressHeaderProps {
  current: number;
  total: number;
  sectionName: string;
  onJump?: (index: number) => void;
}

/**
 * Unified PrepFord examination progress bar and section header.
 * Replaces multi-color rainbow gradients with calm PrepFord teal progress.
 */
export function ExamProgressHeader({
  current,
  total,
  sectionName,
  onJump,
}: ExamProgressHeaderProps) {
  const safeTotal = Math.max(1, total);
  const progress = Math.min(100, Math.max(0, (current / safeTotal) * 100));
  const barRef = useRef<HTMLDivElement | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number>(0);
  const isDragging = useRef(false);

  const percentToIndex = useCallback(
    (clientX: number): number => {
      if (!barRef.current) return current;
      const rect = barRef.current.getBoundingClientRect();
      let percent = (clientX - rect.left) / rect.width;
      percent = Math.max(0, Math.min(1, percent));
      return Math.max(1, Math.min(safeTotal, Math.round(percent * safeTotal)));
    },
    [safeTotal, current]
  );

  const getHoverPercent = useCallback((clientX: number): number => {
    if (!barRef.current) return 0;
    const rect = barRef.current.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * 100;
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!onJump) return;
      setHoverIndex(percentToIndex(e.clientX));
      setHoverPercent(getHoverPercent(e.clientX));
      if (isDragging.current) onJump(percentToIndex(e.clientX));
    },
    [percentToIndex, getHoverPercent, onJump]
  );

  const handleMouseLeave = useCallback(() => {
    if (!isDragging.current) setHoverIndex(null);
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!onJump) return;
      e.preventDefault();
      isDragging.current = true;
      onJump(percentToIndex(e.clientX));

      const onMove = (ev: MouseEvent) => {
        setHoverIndex(percentToIndex(ev.clientX));
        setHoverPercent(getHoverPercent(ev.clientX));
        onJump(percentToIndex(ev.clientX));
      };
      const onUp = () => {
        isDragging.current = false;
        setHoverIndex(null);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [percentToIndex, getHoverPercent, onJump]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!onJump) return;
      onJump(percentToIndex(e.clientX));
    },
    [percentToIndex, onJump]
  );

  return (
    <div
      className="px-4 py-2 border-b border-[#478684]/20"
      style={{
        backgroundColor: "var(--exam-upper-nav-bg, #FFFFFF)",
        color: "var(--exam-upper-nav-text, #12353B)",
      }}
    >
      <div className="max-w-5xl mx-auto flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="shrink-0 font-bold uppercase tracking-wider text-[11px] text-[#478684] truncate max-w-[180px] sm:max-w-xs"
            style={{ fontSize: "var(--exam-upper-nav-font-sm)" }}
          >
            {sectionName}
          </span>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
            ·
          </span>
          <span
            className="shrink-0 font-semibold whitespace-nowrap text-xs tabular-nums"
            style={{ fontSize: "var(--exam-upper-nav-font-sm)" }}
          >
            Question <span className="font-bold text-[#245558] dark:text-[#F4DCAE]">{current}</span>
            <span className="opacity-60"> of {safeTotal}</span>
          </span>
        </div>

        <div
          className={`flex-1 min-w-[140px] relative py-2 ${onJump ? "cursor-pointer" : ""}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onMouseDown={handleMouseDown}
          onClick={handleClick}
          role="progressbar"
          aria-valuenow={current}
          aria-valuemin={1}
          aria-valuemax={safeTotal}
          aria-label={`Examination progress: Question ${current} of ${safeTotal}`}
        >
          {hoverIndex !== null && onJump && (
            <div
              className="absolute -top-6 -translate-x-1/2 flex flex-col items-center z-[1000] pointer-events-none"
              style={{ left: `${hoverPercent}%` }}
            >
              <div className="bg-[#12353B] text-white text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap shadow-md">
                Q {hoverIndex}
              </div>
              <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-[#12353B]" />
            </div>
          )}

          <div
            ref={barRef}
            className="relative h-2 rounded-full bg-[#245558]/10 dark:bg-slate-800 overflow-visible"
          >
            <div
              className="absolute top-0 h-full rounded-full bg-gradient-to-r from-[#245558] to-[#478684] pointer-events-none"
              style={{ width: `${progress}%`, transition: "width 250ms ease" }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none"
              style={{ left: `${progress}%`, transition: "left 250ms ease" }}
            >
              <div className="flex items-center justify-center w-5 h-5 rounded-full bg-white dark:bg-slate-900 border-2 border-[#245558] dark:border-[#478684] shadow-xs text-[9px] font-bold text-[#12353B] dark:text-[#F4DCAE] tabular-nums select-none">
                {current}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
