import { SEEK_GROUPS, type SeekItem, type SeekScope } from "@/lib/services/seek/seekService";
import { resolveNclexPathway } from "@/lib/config/nclexProgramIdentity";
import { EXCLUDED_NON_NCLEX_TRACKS } from "@/lib/config/nclexRouteBoundary";

export const SEEK_DEBOUNCE_MS = 250;
export const SEEK_SUGGEST_DEBOUNCE_MS = 120;
export const SEEK_PER_PAGE = 20;
export const SEEK_MIN_RECORD_LENGTH = 3;
export const SEEK_LATEST_SENTINEL = "__latest__";

export const SEEK_LATEST_WORDS = new Set([
  "new", "newest", "latest", "recent", "recents", "current", "newly", "fresh",
  "new exam", "new exams", "new question", "new questions",
  "latest exam", "latest exams", "latest question", "latest questions",
  "recent exam", "recent exams", "recent question", "recent questions",
  "newest exam", "newest exams", "newest question", "newest questions",
  "whats new", "what's new", "most recent", "just added", "recently added",
]);

export const SEEK_EXAM_MODES = ["Tutor", "Practice", "Exam", "Test", "Adaptive"] as const;
export const SEEK_VALID_SCOPES = SEEK_GROUPS.map((g) => g.scope);

export interface SeekBrandTheme {
  brandName: string;
  primaryButtonClass: string;
  secondaryHoverClass: string;
  focusBorderClass: string;
  accentTextClass: string;
  accentBadgeClass: string;
  headerBgClass: string;
  activeChipClass: string;
}

export const PREPFORD_SEEK_THEME: SeekBrandTheme = {
  brandName: "PrepFord",
  primaryButtonClass:
    "border-[#0A6265] bg-[#0A6265] text-white hover:bg-[#193B42]",
  secondaryHoverClass: "hover:bg-[#F1F6F4] hover:border-[#0A6265]/40",
  focusBorderClass: "focus:border-[#0A6265] focus-visible:ring-[#0A6265]",
  accentTextClass: "text-[#0A6265] hover:text-[#193B42]",
  accentBadgeClass: "bg-[#F1F6F4] text-[#193B42] border-[#D6E9E3]",
  headerBgClass: "bg-[#F1F6F4]/70 border-[#D6E9E3]",
  activeChipClass: "border-[#0A6265] bg-[#0A6265] text-white",
};

export const QUIZNURSE_SEEK_THEME: SeekBrandTheme = {
  brandName: "QuizNurse",
  primaryButtonClass:
    "border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700",
  secondaryHoverClass: "hover:bg-indigo-50",
  focusBorderClass: "focus:border-indigo-500 focus-visible:ring-indigo-500",
  accentTextClass: "text-indigo-600 hover:text-indigo-700",
  accentBadgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  headerBgClass: "bg-slate-50 border-slate-200",
  activeChipClass: "border-indigo-600 bg-indigo-600 text-white",
};

export function resolveSeekDashboard(item: SeekItem): "nclex-rn" | "nclex-pn" {
  const fromSegment = resolveNclexPathway(item.segment, "program");
  if (fromSegment === "NCLEX_PN") return "nclex-pn";
  if (fromSegment === "NCLEX_RN") return "nclex-rn";

  const fromProgram = resolveNclexPathway(item.programName, "program");
  if (fromProgram === "NCLEX_PN") return "nclex-pn";
  if (fromProgram === "NCLEX_RN") return "nclex-rn";

  const candidate = `${item.programName ?? ""} ${item.segment ?? ""} ${item.name ?? ""}`.toLowerCase();
  if (
    candidate.includes("nclex-pn") ||
    candidate.includes("nclex_pn") ||
    candidate.includes("nclex pn") ||
    candidate.includes("practical nurse") ||
    candidate.includes("lpn")
  ) {
    return "nclex-pn";
  }
  return "nclex-rn";
}

export function filterSeekItemsForActiveScope(
  items: SeekItem[],
  activePathway?: "NCLEX_RN" | "NCLEX_PN" | null
): SeekItem[] {
  return items.filter((item) => {
    const rawCandidate = `${item.segment ?? ""} ${item.programName ?? ""}`.toLowerCase();
    for (const track of EXCLUDED_NON_NCLEX_TRACKS) {
      const normalizedTrack = track.replace(/-/g, " ");
      if (rawCandidate.includes(track) || rawCandidate.includes(normalizedTrack)) {
        return false;
      }
    }

    if (!activePathway) return true;
    const itemPathway =
      resolveNclexPathway(item.segment, "program") ??
      resolveNclexPathway(item.programName, "program");
    if (itemPathway && itemPathway !== activePathway) {
      return false;
    }
    if (!itemPathway) {
      const dash = resolveSeekDashboard(item);
      if (activePathway === "NCLEX_PN" && dash !== "nclex-pn" && rawCandidate.includes("nclex")) {
        return false;
      }
      if (activePathway === "NCLEX_RN" && dash === "nclex-pn") {
        return false;
      }
    }
    return true;
  });
}

export function buildSeekHref(
  scope: SeekScope,
  item: SeekItem,
  mode: string
): string | undefined {
  const id = encodeURIComponent(item.guidId);
  const dash = resolveSeekDashboard(item);
  switch (scope) {
    case "program":
      return `/dashboards/${dash}`;
    case "course":
      return `/dashboards/${dash}/vista/learning/subjects/distinct/overview?identifier=${id}`;
    case "subject":
      return `/dashboards/${dash}/vista/assessment/exams/distinct/overview?level=subject&identifier=${id}`;
    case "assessment":
      return `/dashboards/${dash}/vista/assessment/exams/distinct/overview?identifier=${id}`;
    case "exam":
      return `/web/${dash}/vista/exam/generic?mode=${encodeURIComponent(mode)}&identifier=${id}`;
    case "diy_exam":
      return `/web/${dash}/vista/exam/generic?mode=${encodeURIComponent(mode)}&diyidentifier=${id}`;
    case "question":
      return item.examGuidId
        ? `/web/${dash}/vista/exam/generic?mode=${encodeURIComponent(mode)}&identifier=${encodeURIComponent(item.examGuidId)}&target=${id}`
        : undefined;
    default:
      return undefined;
  }
}

export function scopeLabel(s?: string | null): string {
  return SEEK_GROUPS.find((g) => g.scope === s)?.label ?? s ?? "";
}

export function timeAgo(iso: string): string {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export const SEEK_CARD_TONES = [
  { bg: "bg-rose-50", border: "border-rose-200", hover: "hover:border-rose-400", activeBg: "bg-rose-100", ring: "ring-rose-300", trail: "text-rose-700", chev: "text-rose-300" },
  { bg: "bg-sky-50", border: "border-sky-200", hover: "hover:border-sky-400", activeBg: "bg-sky-100", ring: "ring-sky-300", trail: "text-sky-700", chev: "text-sky-300" },
  { bg: "bg-emerald-50", border: "border-emerald-200", hover: "hover:border-emerald-400", activeBg: "bg-emerald-100", ring: "ring-emerald-300", trail: "text-emerald-700", chev: "text-emerald-300" },
  { bg: "bg-amber-50", border: "border-amber-200", hover: "hover:border-amber-400", activeBg: "bg-amber-100", ring: "ring-amber-300", trail: "text-amber-700", chev: "text-amber-300" },
  { bg: "bg-violet-50", border: "border-violet-200", hover: "hover:border-violet-400", activeBg: "bg-violet-100", ring: "ring-violet-300", trail: "text-violet-700", chev: "text-violet-300" },
  { bg: "bg-teal-50", border: "border-teal-200", hover: "hover:border-teal-400", activeBg: "bg-teal-100", ring: "ring-teal-300", trail: "text-teal-700", chev: "text-teal-300" },
  { bg: "bg-fuchsia-50", border: "border-fuchsia-200", hover: "hover:border-fuchsia-400", activeBg: "bg-fuchsia-100", ring: "ring-fuchsia-300", trail: "text-fuchsia-700", chev: "text-fuchsia-300" },
  { bg: "bg-orange-50", border: "border-orange-200", hover: "hover:border-orange-400", activeBg: "bg-orange-100", ring: "ring-orange-300", trail: "text-orange-700", chev: "text-orange-300" },
  { bg: "bg-cyan-50", border: "border-cyan-200", hover: "hover:border-cyan-400", activeBg: "bg-cyan-100", ring: "ring-cyan-300", trail: "text-cyan-700", chev: "text-cyan-300" },
  { bg: "bg-lime-50", border: "border-lime-200", hover: "hover:border-lime-400", activeBg: "bg-lime-100", ring: "ring-lime-300", trail: "text-lime-700", chev: "text-lime-300" },
] as const;

export function toneFor(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return SEEK_CARD_TONES[h % SEEK_CARD_TONES.length];
}
