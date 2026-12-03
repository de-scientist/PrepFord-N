"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CheckCircle2, GraduationCap, ShieldCheck, Stethoscope } from "lucide-react";
import { APP_NAME } from "@/lib/config/config";

interface PathwaySpotlight {
  id: "NCLEX_RN" | "NCLEX_PN";
  badge: string;
  title: string;
  subtitle: string;
  highlights: string[];
  bpm: string;
}

const PATHWAY_SPOTLIGHTS: PathwaySpotlight[] = [
  {
    id: "NCLEX_RN",
    badge: "NCLEX-RN",
    title: "Registered Nurse Licensure Readiness",
    subtitle: "Clinical judgment, acute care prioritization, and Next-Gen SATA mastery built for RN candidates.",
    highlights: [
      "NCSBN Clinical Judgment Measurement Model",
      "50-question custom & timed exam simulations",
      "Curated 7-domain study hub & SM-2 flashcards",
    ],
    bpm: "72 BPM • Sinus Rhythm",
  },
  {
    id: "NCLEX_PN",
    badge: "NCLEX-PN",
    title: "Practical Nurse Licensure Readiness",
    subtitle: "Focused LPN/LVN scope-of-practice preparation with structured delegation and safe care drills.",
    highlights: [
      "Dedicated NCLEX-PN pathway isolation",
      "Assessment & Tutor modes with clinical rationales",
      "Real-time progress tracking & weak-area alerts",
    ],
    bpm: "76 BPM • Sinus Rhythm",
  },
];

export interface AuthSplitLayoutProps {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/**
 * Full-page, distraction-free two-column authentication shell for PrepFord.
 * Renders without the public Navbar/Footer while preserving responsive brand clarity.
 */
export function AuthSplitLayout({
  mode,
  title,
  subtitle,
  children,
}: AuthSplitLayoutProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const active = PATHWAY_SPOTLIGHTS[activeIndex];

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 grid grid-cols-1 lg:grid-cols-12">
      {/* LEFT PANEL: Animated PrepFord Clinical Showcase (Desktop) */}
      <aside
        aria-label="PrepFord Nursing Platform Overview"
        className="relative hidden lg:flex lg:col-span-5 xl:col-span-6 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0F233F] via-[#142B4A] to-[#0D5C56] p-10 xl:p-14 text-white"
      >
        {/* Subtle clinical ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl"
        />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-md">
              <Image
                src="/prepford-logo.png"
                alt={`${APP_NAME} logo`}
                width={36}
                height={36}
                className="h-8 w-8 object-contain"
                priority
              />
            </div>
            <div>
              <span className="block text-xl font-extrabold tracking-tight text-white">
                {APP_NAME}
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-widest text-teal-200/90">
                NCLEX-RN &amp; NCLEX-PN Prep
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/20 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to site
          </Link>
        </div>

        {/* Center Interactive Clinical Pulse Card */}
        <div className="relative z-10 my-auto py-8 space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-500/15 px-3.5 py-1 text-xs font-semibold text-teal-100">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
            {mode === "login"
              ? "Verified Clinical Exam Environment"
              : "Start Your Licensure Preparation"}
          </div>

          <h2 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-white">
            Prepare with clinical precision for exam day.
          </h2>

          {/* Interactive Pathway Selector */}
          <div
            role="tablist"
            aria-label="Preview nursing licensure pathways"
            className="inline-flex rounded-xl bg-white/10 p-1 backdrop-blur-sm border border-white/15"
          >
            {PATHWAY_SPOTLIGHTS.map((item, idx) => {
              const Icon = item.id === "NCLEX_RN" ? GraduationCap : Stethoscope;
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveIndex(idx)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    selected
                      ? "bg-white text-[#142B4A] shadow-sm"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.badge}
                </button>
              );
            })}
          </div>

          {/* Animated ECG Monitor & Pathway Card */}
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md shadow-xl space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-teal-200">
                {active.badge} Pathway
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                {active.bpm}
              </span>
            </div>

            {/* Live animated sinus rhythm SVG */}
            <div className="rounded-xl bg-[#0B1B31]/75 border border-white/10 px-3 py-2.5 overflow-hidden">
              <svg
                viewBox="0 0 360 56"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-12 w-full"
                aria-hidden="true"
              >
                <line x1="0" y1="32" x2="360" y2="32" stroke="#5EEAD4" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="3 3" />
                <path
                  d="M0 32 H55 L63 26 L71 32 H88 L94 38 L104 8 L114 48 L121 32 H144 Q155 20 166 32 H225 L233 26 L241 32 H258 L264 38 L274 8 L284 48 L291 32 H314 Q325 20 336 32 H360"
                  stroke="#5EEAD4"
                  strokeOpacity="0.2"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0 32 H55 L63 26 L71 32 H88 L94 38 L104 8 L114 48 L121 32 H144 Q155 20 166 32 H225 L233 26 L241 32 H258 L264 38 L274 8 L284 48 L291 32 H314 Q325 20 336 32 H360"
                  stroke="#2DD4BF"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="460"
                  strokeDashoffset="460"
                  className="animate-[authEcgPulse_2.8s_linear_infinite]"
                />
              </svg>
              <style>{`
                @keyframes authEcgPulse {
                  0% { stroke-dashoffset: 460; }
                  100% { stroke-dashoffset: -460; }
                }
              `}</style>
            </div>

            <div>
              <h3 className="text-base font-bold text-white">{active.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-200/90">
                {active.subtitle}
              </p>
            </div>

            <ul className="space-y-2">
              {active.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-white/90">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Trust Footnote */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-slate-300/85">
          <span>Server-enforced RN &amp; PN pathway isolation</span>
          <span>&copy; {new Date().getFullYear()} {APP_NAME}</span>
        </div>
      </aside>

      {/* RIGHT PANEL: Clean Accessible Authentication Form */}
      <main className="lg:col-span-7 xl:col-span-6 flex flex-col min-h-screen">
        {/* Responsive Mobile/Tablet Brand Strip */}
        <div className="flex lg:hidden items-center justify-between bg-gradient-to-r from-[#142B4A] to-[#0F766E] px-4 py-3.5 text-white shadow-sm">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white p-1">
              <Image
                src="/prepford-logo.png"
                alt={`${APP_NAME} logo`}
                width={28}
                height={28}
                className="h-7 w-7 object-contain"
                priority
              />
            </div>
            <div>
              <span className="block text-base font-extrabold leading-tight">{APP_NAME}</span>
              <span className="block text-[10px] uppercase tracking-wider text-teal-100">
                NCLEX-RN &amp; NCLEX-PN
              </span>
            </div>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </Link>
        </div>

        {/* Form Container */}
        <div className="flex-1 flex flex-col justify-center px-4 py-8 sm:px-8 md:px-12 lg:px-14">
          <div className="mx-auto w-full max-w-md space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {subtitle}
              </p>
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
