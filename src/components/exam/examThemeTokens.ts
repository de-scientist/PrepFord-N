/**
 * Official PrepFord Examination Workspace Design Tokens & Variants.
 * Single source of truth for examination UI hierarchy across Vista, CAT, RAT, and StandAlone runners.
 */

export const EXAM_BRAND_TOKENS = {
  primary: "#245558",
  secondary: "#478684",
  deep: "#12353B",
  gold: "#C79C5E",
  lightGold: "#F4DCAE",
  warmBg: "#FBF9F4",
  darkBg: "#0B1220",
  darkSurface: "#142033",
} as const;

export type ExamButtonHierarchy =
  | "primary"
  | "secondary"
  | "utility"
  | "destructive"
  | "warning";

export const EXAM_BUTTON_VARIANTS: Record<ExamButtonHierarchy, string> = {
  primary:
    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#245558] hover:bg-[#12353B] text-white font-semibold border border-[#245558] shadow-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#245558] focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed",
  secondary:
    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FBF9F4] hover:bg-[#F4DCAE]/40 text-[#12353B] font-semibold border border-[#478684]/40 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-600 dark:hover:bg-slate-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#478684] focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed",
  utility:
    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-white hover:bg-[#FBF9F4] text-[#245558] font-medium border border-slate-200 hover:border-[#478684]/50 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#478684] focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed",
  destructive:
    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-white hover:bg-red-50 text-red-700 font-semibold border border-red-300 hover:border-red-400 dark:bg-slate-900 dark:text-red-400 dark:border-red-800/70 dark:hover:bg-red-950/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed",
  warning:
    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F4DCAE]/60 hover:bg-[#F4DCAE] text-[#12353B] font-semibold border border-[#C79C5E] dark:bg-amber-950/40 dark:text-[#F4DCAE] dark:border-[#C79C5E]/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C79C5E] focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed",
};

export type ExamTimerStatus = "normal" | "warning" | "critical";

export function getTimerStatus(
  secondsLeft: number,
  totalSeconds: number,
  options?: { timeUp?: boolean; timeWarning?: boolean }
): ExamTimerStatus {
  if (options?.timeUp || (totalSeconds > 0 && secondsLeft <= 60)) {
    return "critical";
  }
  if (
    options?.timeWarning ||
    (totalSeconds > 0 && (secondsLeft <= totalSeconds * 0.2 || secondsLeft <= 300))
  ) {
    return "warning";
  }
  return "normal";
}

export function formatCountdownTime(secs: number): string {
  const safe = Math.max(0, Math.floor(secs));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [
    h > 0 ? String(h).padStart(2, "0") : null,
    String(m).padStart(2, "0"),
    String(s).padStart(2, "0"),
  ]
    .filter(Boolean)
    .join(":");
}

export function formatElapsedTime(secs: number): string {
  const safe = Math.max(0, Math.floor(secs));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
