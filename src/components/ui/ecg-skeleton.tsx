"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type SkeletonProps = React.HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800/80",
        className
      )}
      {...props}
    />
  );
}

export interface EcgHeartbeatSkeletonProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

/**
 * shadcn/ui-compatible skeleton loader with a clinical ECG / sinus rhythm
 * heartbeat visual treatment for PrepFord nursing workflows.
 */
export function EcgHeartbeatSkeleton({
  label = "Loading clinical workspace…",
  compact = false,
  className,
}: EcgHeartbeatSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white/90 text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200",
        compact ? "gap-3 p-4" : "gap-5 p-8",
        className
      )}
    >
      <div className="relative w-full max-w-xs overflow-hidden">
        <svg
          viewBox="0 0 320 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={cn("w-full", compact ? "h-10" : "h-14")}
          aria-hidden="true"
        >
          {/* Baseline subtle clinical grid line */}
          <line
            x1="0"
            y1="36"
            x2="320"
            y2="36"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          {/* Faint background ECG trace */}
          <path
            d="M0 36 H52 L60 30 L68 36 H82 L88 42 L98 8 L108 54 L115 36 H134 Q144 24 154 36 H204 L212 30 L220 36 H234 L240 42 L250 8 L260 54 L267 36 H286 Q296 24 306 36 H320"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Animated sinus rhythm pulse */}
          <path
            d="M0 36 H52 L60 30 L68 36 H82 L88 42 L98 8 L108 54 L115 36 H134 Q144 24 154 36 H204 L212 30 L220 36 H234 L240 42 L250 8 L260 54 L267 36 H286 Q296 24 306 36 H320"
            stroke="url(#prepfordEcgGradient)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="420"
            strokeDashoffset="420"
            className="animate-[prepfordEcgSweep_2.1s_ease-in-out_infinite]"
          />
          <defs>
            <linearGradient id="prepfordEcgGradient" x1="0" y1="0" x2="320" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0f766e" stopOpacity="0.2" />
              <stop offset="55%" stopColor="#0f766e" />
              <stop offset="100%" stopColor="#142b4a" />
            </linearGradient>
          </defs>
        </svg>
        <style>{`
          @keyframes prepfordEcgSweep {
            0% { stroke-dashoffset: 420; opacity: 0.4; }
            55% { stroke-dashoffset: 0; opacity: 1; }
            100% { stroke-dashoffset: -420; opacity: 0.4; }
          }
        `}</style>
      </div>

      {!compact && (
        <div className="w-full max-w-sm space-y-2.5">
          <Skeleton className="h-3.5 w-3/4 mx-auto" />
          <Skeleton className="h-3 w-1/2 mx-auto" />
        </div>
      )}

      <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </p>
    </div>
  );
}
