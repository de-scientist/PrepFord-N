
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

// ─────────────────────────────────────────────────────────────────────────────
// Segment presentation (strictly NCLEX-RN & NCLEX-PN)
// ─────────────────────────────────────────────────────────────────────────────

interface SegmentPresentation {
    icon: LucideIcon;
    accent: string;
    ring: string;
    subtitle: string;
}

const SEGMENT_PRESENTATION: Record<string, SegmentPresentation> = {
    NCLEX_RN: {
        icon: GraduationCap,
        accent: "from-[#142B4A] to-[#0F766E]",
        ring: "hover:ring-[#0F766E]/40",
        subtitle: "Registered Nurse (RN) Licensure Preparation",
    },
    NCLEX_PN: {
        icon: Stethoscope,
        accent: "from-[#0F766E] to-[#0D9488]",
        ring: "hover:ring-teal-500/40",
        subtitle: "Practical / Vocational Nurse (LPN/LVN) Licensure Preparation",
    },
};

const DEFAULT_PRESENTATION: SegmentPresentation = {
    icon: Layers,
    accent: "from-slate-600 to-slate-800",
    ring: "hover:ring-slate-400",
    subtitle: "NCLEX Licensure Preparation",
};

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard routing
// ─────────────────────────────────────────────────────────────────────────────

const SEGMENT_DASHBOARD_MAP: Record<string, string> = {
    NCLEX_RN: "nclex-rn",
    NCLEX_PN: "nclex-pn",
};

const SEGMENT_ORDER = [
    "NCLEX_RN",
    "NCLEX_PN",
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// Entrance Page
// ─────────────────────────────────────────────────────────────────────────────

export default function EntrancePage() {
    const { programs, isLoading } = useRelativeStrataPrograms();

    const orderedPrograms = programs
        .filter((p) => Boolean(SEGMENT_DASHBOARD_MAP[p.segment ?? ""]))
        .sort((a, b) => {
            const aIndex = SEGMENT_ORDER.indexOf(
                (a.segment ?? "") as (typeof SEGMENT_ORDER)[number]
            );

            const bIndex = SEGMENT_ORDER.indexOf(
                (b.segment ?? "") as (typeof SEGMENT_ORDER)[number]
            );

            return (
                (aIndex === -1 ? SEGMENT_ORDER.length : aIndex) -
                (bIndex === -1 ? SEGMENT_ORDER.length : bIndex)
            );
        });

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 px-2 py-5 sm:px-6 sm:py-10 lg:px-8">

            <div className="mx-auto max-w-7xl">

                {/* Page heading */}
                <div className="mb-5 text-center sm:mb-9">

                    <h1 className="text-xl font-extrabold text-slate-900 sm:text-3xl lg:text-4xl">
                        Where would you like to start?
                    </h1>

                    <p className="mx-auto mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-500 sm:mt-3 sm:text-sm">
                        Pick a track below to jump into practice exams, study
                        resources, and progress tracking built for that path.
                    </p>

                </div>

                {/* Loading */}
                {isLoading && (
                    <div className="mx-auto max-w-xl py-8">
                        <EcgHeartbeatSkeleton label="Loading NCLEX-RN and NCLEX-PN programmes…" />
                    </div>
                )}

                {/* Empty state */}
                {!isLoading && orderedPrograms.length === 0 && (
                    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                        <p className="text-base font-bold text-slate-900">
                            No programmes are currently available
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                            You can still explore our NCLEX-RN and NCLEX-PN overview pages directly.
                        </p>
                        <div className="mt-5 flex flex-wrap justify-center gap-3">
                            <Link
                                href="/nclex-rn"
                                className="rounded-xl bg-[#142B4A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B3A63] transition"
                            >
                                Explore NCLEX-RN
                            </Link>
                            <Link
                                href="/nclex-pn"
                                className="rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] transition"
                            >
                                Explore NCLEX-PN
                            </Link>
                        </div>
                    </div>
                )}

                {/* Responsive cards */}
                <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-7">

                    {orderedPrograms.map((program) => {
                        const segment = program.segment ?? "";

                        const presentation =
                            SEGMENT_PRESENTATION[segment] ??
                            DEFAULT_PRESENTATION;

                        const Icon = presentation.icon;

                        const dashboardSlug = SEGMENT_DASHBOARD_MAP[segment];

                        if (!dashboardSlug) return null;

                        const accessHref = `/dashboards/${dashboardSlug}`;
                        const subscriptionsHref = `/pages/exams/${dashboardSlug}`;

                        return (
                            <div
                                key={program.guidId}
                                className={`
                                    group relative flex min-w-0 flex-col
                                    overflow-hidden rounded-xl border
                                    border-slate-200 bg-white
                                    p-2.5 shadow-sm ring-1 ring-transparent
                                    transition-all duration-300
                                    hover:-translate-y-1 hover:shadow-lg
                                    sm:rounded-2xl sm:p-5 sm:ring-2
                                    lg:p-6
                                    ${presentation.ring}
                                `}
                            >

                                {/* Featured badge */}
                                {program.isFeatured && (
                                    <div className="
                                        absolute right-1.5 top-1.5 z-10
                                        rounded-full bg-amber-400
                                        px-1.5 py-0.5
                                        text-[7px] font-extrabold
                                        uppercase tracking-wide text-amber-950
                                        shadow-sm
                                        sm:right-3 sm:top-3
                                        sm:px-2.5 sm:py-1 sm:text-[10px]
                                    ">
                                        ⭐ Featured
                                    </div>
                                )}

                                {/* Card content */}
                                <div className="min-w-0">

                                    {/* Icon and title */}
                                    <div className="
                                        mb-2 flex min-w-0 items-center gap-2
                                        pr-0
                                        sm:mb-3 sm:gap-3
                                    ">

                                        <div
                                            className={`
                                                flex h-8 w-8 shrink-0
                                                items-center justify-center
                                                rounded-lg bg-gradient-to-br
                                                ${presentation.accent}
                                                text-white shadow-sm
                                                transition-transform duration-300
                                                group-hover:scale-105
                                                sm:h-11 sm:w-11 sm:rounded-xl
                                            `}
                                        >
                                            <Icon
                                                size={17}
                                                className="sm:hidden"
                                            />

                                            <Icon
                                                size={23}
                                                className="hidden sm:block"
                                            />
                                        </div>

                                        <h2 className="
                                            min-w-0 break-words
                                            text-[11px] font-extrabold
                                            leading-tight text-slate-900
                                            sm:text-base
                                            lg:text-lg
                                        ">
                                            {program.name}
                                        </h2>

                                    </div>

                                    {/* Description */}
                                    {program.description && (
                                        <p className="
                                            line-clamp-2
                                            text-[9px] leading-snug
                                            text-slate-500
                                            sm:line-clamp-3
                                            sm:text-xs sm:leading-relaxed
                                        ">
                                            {program.description}
                                        </p>
                                    )}

                                    {/* Metadata */}
                                    <div className="
                                        mt-2 flex flex-wrap items-center
                                        gap-1
                                        sm:mt-3 sm:gap-1.5
                                    ">

                                        {typeof program.coursesCount === "number" && (
                                            <span className="
                                                rounded-full bg-slate-100
                                                px-1.5 py-0.5
                                                text-[8px] font-semibold
                                                text-slate-600
                                                sm:px-2.5 sm:py-1 sm:text-[10px]
                                            ">
                                                {program.coursesCount} Course
                                                {program.coursesCount !== 1 ? "s" : ""}
                                            </span>
                                        )}

                                        {program.level && (
                                            <span className="
                                                max-w-full truncate
                                                rounded-full bg-slate-100
                                                px-1.5 py-0.5
                                                text-[8px] font-semibold
                                                text-slate-600
                                                sm:px-2.5 sm:py-1 sm:text-[10px]
                                            ">
                                                {program.level}
                                            </span>
                                        )}

                                        {program.difficulty && (
                                            <span className="
                                                max-w-full truncate
                                                rounded-full bg-slate-100
                                                px-1.5 py-0.5
                                                text-[8px] font-semibold
                                                text-slate-600
                                                sm:px-2.5 sm:py-1 sm:text-[10px]
                                            ">
                                                {program.difficulty}
                                            </span>
                                        )}

                                    </div>

                                </div>

                                {/* Action buttons */}
                                <div className="
                                    mt-2 grid grid-cols-1 gap-1
                                    sm:mt-5 sm:grid-cols-2 sm:gap-2
                                ">

                                    <Link
                                        href={subscriptionsHref}
                                        className="
                                            flex min-h-7 items-center
                                            justify-center rounded-md
                                            border border-slate-300
                                            bg-green-100 px-1.5 py-1
                                            text-center text-[9px]
                                            font-bold leading-tight
                                            text-slate-700
                                            transition-colors
                                            hover:bg-yellow-300
                                            sm:min-h-9 sm:rounded-lg
                                            sm:px-2 sm:text-xs
                                        "
                                    >
                                        View Plans
                                    </Link>

                                    <Link
                                        href={accessHref}
                                        className={`
                                            flex min-h-7 items-center
                                            justify-center gap-1 rounded-md
                                            bg-gradient-to-br
                                            ${presentation.accent}
                                            px-1.5 py-1 text-center
                                            text-[9px] font-bold
                                            leading-tight text-white
                                            shadow-sm transition-opacity
                                            hover:opacity-90
                                            sm:min-h-9 sm:rounded-lg
                                            sm:px-2 sm:text-xs
                                        `}
                                    >
                                        <span>Start Practice</span>

                                        <ArrowRight
                                            size={11}
                                            className="
                                                hidden sm:block shrink-0
                                                transition-transform
                                                group-hover:translate-x-1
                                            "
                                        />
                                    </Link>

                                </div>

                                {/* Decorative hover glow */}
                                <div
                                    className={`
                                        pointer-events-none absolute
                                        -right-10 -top-10 h-24 w-24
                                        rounded-full bg-gradient-to-br
                                        ${presentation.accent}
                                        opacity-0 blur-2xl
                                        transition-opacity duration-300
                                        group-hover:opacity-20
                                    `}
                                />

                            </div>
                        );
                    })}

                </div>

            </div>

        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ; Skewblanc - The Winds Chase Us ⚓
// ─────────────────────────────────────────────────────────────────────────────
