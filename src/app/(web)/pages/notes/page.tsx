"use client";

import Link from "next/link";
import {
    Stethoscope,
    GraduationCap,
    ArrowRight,
    Layers,
    LucideIcon,
} from "lucide-react";
import { useRelativeStrataPrograms } from "@/lib/hooks/nexus/strata/learning/programs/relative/useRelativeStrataPrograms";
import { EcgHeartbeatSkeleton } from "@/components/ui/ecg-skeleton";

interface SegmentPresentation {
    icon: LucideIcon;
    accent: string;
    ring: string;
}

const SEGMENT_PRESENTATION: Record<string, SegmentPresentation> = {
    NCLEX_RN: { icon: GraduationCap, accent: "from-[#142B4A] to-[#0F766E]", ring: "hover:ring-[#0F766E]/40" },
    NCLEX_PN: { icon: Stethoscope, accent: "from-[#0F766E] to-[#0D9488]", ring: "hover:ring-teal-500/40" },
};

const DEFAULT_PRESENTATION: SegmentPresentation = {
    icon: Layers,
    accent: "from-slate-600 to-slate-800",
    ring: "hover:ring-slate-400",
};

const SEGMENT_DASHBOARD_MAP: Record<string, string> = {
  NCLEX_RN: 'nclex-rn',
  NCLEX_PN: 'nclex-pn',
};

const SEGMENT_ORDER = [
    "NCLEX_RN",
    "NCLEX_PN",
] as const;

export default function EntrancePage() {
    const { programs, isLoading } = useRelativeStrataPrograms();

    // Order programs to match the intended display order, filtered to active NCLEX scope
    const orderedPrograms = programs
        .filter((p) => Boolean(SEGMENT_DASHBOARD_MAP[p.segment ?? ""]))
        .sort((a, b) => {
            const aIndex = SEGMENT_ORDER.indexOf((a.segment ?? "") as (typeof SEGMENT_ORDER)[number]);
            const bIndex = SEGMENT_ORDER.indexOf((b.segment ?? "") as (typeof SEGMENT_ORDER)[number]);
            const aRank = aIndex === -1 ? SEGMENT_ORDER.length : aIndex;
            const bRank = bIndex === -1 ? SEGMENT_ORDER.length : bIndex;
            return aRank - bRank;
        });

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 px-4 py-12 sm:px-8">
            <div className="mx-auto max-w-7xl">
                <div className="mb-10 text-center">
                    <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
                        Where would you like to Start Reading ?
                    </h1>
                    <p className="mt-3 text-slate-500">
                        Pick a track below to jump into practice exams, study resources, and progress tracking built for that path.
                    </p>
                </div>

                {isLoading && (
                    <div className="mx-auto max-w-xl py-8">
                        <EcgHeartbeatSkeleton label="Loading NCLEX study tracks…" />
                    </div>
                )}

                {!isLoading && orderedPrograms.length === 0 && (
                    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                        <p className="text-base font-bold text-slate-900">
                            No study tracks found right now
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                            Access the RN or PN study hub directly from your licensure dashboard.
                        </p>
                    </div>
                )}

                <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 sm:grid-cols-2">
                    {orderedPrograms.map((program) => {
                        const segment = program.segment ?? "";
                        const presentation = SEGMENT_PRESENTATION[segment] ?? DEFAULT_PRESENTATION;
                        const Icon = presentation.icon;

                        const dashboardSlug = SEGMENT_DASHBOARD_MAP[segment];
                        if (!dashboardSlug) return null;

                        const accessHref = `/dashboards/${dashboardSlug}`;
                        const subscriptionsHref = `/pages/exams/${dashboardSlug}`;

                        return (
                            <div
                                key={program.guidId}
                                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ring-2 ring-transparent transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${presentation.ring}`}
                            >
                                {/* Featured badge */}
                                {program.isFeatured && (
                                    <div className="absolute right-4 top-4 z-10 flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-950 shadow">
                                        ⭐ Featured
                                    </div>
                                )}

                                <div>
                                    {/* Icon + Name on the same row */}
                                    <div className="mb-3 flex items-center gap-3 pr-16">
                                        <div
                                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${presentation.accent} text-white shadow-md transition-transform duration-300 group-hover:scale-110`}
                                        >
                                            <Icon size={24} />
                                        </div>
                                        <h2 className="text-lg font-bold leading-snug text-slate-900">
                                            {program.name}
                                        </h2>
                                    </div>

                                    {/* Description */}
                                    {program.description && (
                                        <p className="mt-1 text-sm leading-relaxed text-slate-500">
                                            {program.description}
                                        </p>
                                    )}

                                    {/* Meta row — courses count + level, if present */}
                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        {typeof program.coursesCount === "number" && (
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                                {program.coursesCount} Course{program.coursesCount !== 1 ? "s" : ""}
                                            </span>
                                        )}
                                        {program.level && (
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                                {program.level}
                                            </span>
                                        )}
                                        {program.difficulty && (
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                                {program.difficulty}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Action row — two buttons side by side */}
                                <div className="mt-6 grid grid-cols-2 gap-2">
                                    <Link
                                        href={subscriptionsHref}
                                        className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-green-200 text-slate-700 transition-colors hover:bg-yellow-300"
                                    >
                                        Start Reading
                                    </Link>

                                    <Link
                                        href={accessHref}
                                        className={`flex items-center justify-center gap-1 rounded-lg bg-gradient-to-br ${presentation.accent} px-3 py-2 text-xs font-semibold text-white shadow transition-transform duration-300 hover:opacity-90`}
                                    >
                                        Open Exams
                                        <ArrowRight
                                            size={14}
                                            className="transition-transform duration-300 group-hover:translate-x-1"
                                        />
                                    </Link>
                                </div>

                                {/* Decorative corner glow on hover */}
                                <div
                                    className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br ${presentation.accent} opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-20`}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ;  Skewblanc - The Winds Chase Us ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────