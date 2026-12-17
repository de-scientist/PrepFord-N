"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BookOpen,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  ClipboardCheck,
  Activity,
  Sparkles,
} from "lucide-react";

const FEATURE_BLOCKS = [
  {
    id: "ngn-case-studies",
    badge: "Next Generation NCLEX",
    title: "Unfolding EHR Case Studies & Clinical Judgment",
    description:
      "Practice multi-tab electronic health records, vital sign trends, diagnostic lab panels, and nursing progress notes that mirror real clinical decision-making.",
    bullets: [
      "6-step NCSBN Clinical Judgment Measurement Model alignment",
      "Matrix, bowtie, trend, and extended multiple-response formats",
      "Separate RN and PN scope-of-practice pathways",
    ],
    image: "/images/illustrations/prepford-ehr-unfolding-case.png",
    imageAlt: "PrepFord unfolding EHR case study interface",
    href: "/nclex-rn",
    cta: "Explore RN Pathway",
  },
  {
    id: "pathophysiology-rationales",
    badge: "Deep Rationales",
    title: "Option-by-Option Pathophysiologic Rationales",
    description:
      "Every question includes clear clinical reasoning explaining why the correct intervention is prioritized and why each distractor is unsafe or premature.",
    bullets: [
      "Pathophysiology, pharmacology, and safety priorities in one view",
      "Direct links to high-yield clinical study notes",
      "Exam Mode and Tutor Mode support across assessments",
    ],
    image: "/images/illustrations/prepford-pathophysiology-rationales.png",
    imageAlt: "PrepFord pathophysiologic rationale breakdown",
    href: "/study-guide",
    cta: "Browse Study Guide",
  },
  {
    id: "readiness-analytics",
    badge: "CAT & Readiness",
    title: "Adaptive CAT, RAT & Client Needs Analytics",
    description:
      "Track readiness across all NCSBN Client Needs categories with server-scored CAT, Readiness Assessment Tests (RAT), and StandAlone practice.",
    bullets: [
      "Real-time performance breakdown by Client Needs domain",
      "Honest readiness indicators without inflated pass guarantees",
      "Spaced-repetition SM-2 flashcards and personal study notes",
    ],
    image: "/images/illustrations/prepford-readiness-analytics.png",
    imageAlt: "PrepFord readiness analytics and Client Needs breakdown",
    href: "/subscriptions",
    cta: "Compare Plans",
  },
];

export function FeaturesPageClient() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <section className="pt-16 pb-14 px-4 sm:px-6 lg:pt-24 lg:pb-18 lg:px-8 bg-gradient-to-b from-teal-50/60 via-background to-background dark:from-teal-950/20 dark:via-background dark:to-background border-b border-border/40">
        <div className="mx-auto max-w-4xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-teal-800 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Built for Modern Nursing Licensure</span>
          </div>
          <h1 className="text-3xl font-serif font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl leading-tight">
            Designed for Authentic Clinical Judgment
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            PrepFord combines Next Generation NCLEX question formats, option-by-option distractor analysis, server-scored readiness assessments, and an integrated 7-domain nursing study guide into one cohesive learning system.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
            >
              <span>Explore Question Modules</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/study-guide"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
            >
              <BookOpen className="h-4 w-4 text-secondary" aria-hidden="true" />
              <span>Browse Free Study Guide</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        {FEATURE_BLOCKS.map((block, index) => (
          <div
            key={block.id}
            id={block.id}
            className="rounded-3xl border border-border/60 bg-card p-6 sm:p-8 lg:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className={`lg:col-span-6 space-y-4 ${index % 2 === 1 ? "lg:order-2" : ""}`}>
              <span className="inline-flex items-center rounded-full bg-secondary/12 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-secondary">
                {block.badge}
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-foreground leading-snug">
                {block.title}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {block.description}
              </p>
              <ul className="space-y-2 pt-1">
                {block.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2.5 text-sm text-foreground/90">
                    <CheckCircle2 className="h-4 w-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  href={block.href}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:underline"
                >
                  <span>{block.cta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className={`lg:col-span-6 ${index % 2 === 1 ? "lg:order-1" : ""}`}>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border/60 bg-muted/30">
                <Image
                  src={block.image}
                  alt={block.imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-contain p-3"
                />
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-2 shadow-xs">
            <ClipboardCheck className="h-6 w-6 text-secondary" aria-hidden="true" />
            <h3 className="text-lg font-serif font-bold text-foreground">Exam &amp; Tutor Modes</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Switch seamlessly between timed simulation and immediate rationale feedback.
            </p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-2 shadow-xs">
            <Activity className="h-6 w-6 text-secondary" aria-hidden="true" />
            <h3 className="text-lg font-serif font-bold text-foreground">SM-2 Flashcards &amp; Notes</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Reinforce weak clinical domains with spaced-repetition flashcards and personal notes.
            </p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-card p-6 space-y-2 shadow-xs">
            <ShieldCheck className="h-6 w-6 text-secondary" aria-hidden="true" />
            <h3 className="text-lg font-serif font-bold text-foreground">Server-Scored Integrity</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Assessments are validated and scored server-side with zero answer-key leakage.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
