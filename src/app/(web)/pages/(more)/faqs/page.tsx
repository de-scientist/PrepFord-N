import type { Metadata } from "next";
import Link from "next/link";
import { HelpCircle, ArrowRight, GraduationCap, Stethoscope } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/config/siteLinks";

export const metadata: Metadata = {
  title: "FAQs — NCLEX-RN & NCLEX-PN Exam Preparation",
  description:
    "Frequently asked questions about PrepFord NCLEX, NCLEX-RN and NCLEX-PN pathways, CAT, RAT, StandAlone assessments, Tutor vs Assessment Mode, and study resources.",
  alternates: {
    canonical: "/pages/faqs",
  },
};

const FAQS = [
  {
    q: "What nursing licensure exams does PrepFord NCLEX support?",
    a: "PrepFord NCLEX focuses exclusively on two independent licensure examination pathways: NCLEX-RN (Registered Nurse) and NCLEX-PN (Practical / Vocational Nurse). Each pathway has its own dashboard, subjects, Client Needs domains, question pool, study library, and performance analytics.",
  },
  {
    q: "How does NCLEX-RN preparation differ from NCLEX-PN preparation?",
    a: "NCLEX-RN aligns with Registered Nurse clinical judgment and the 6-step NCSBN Clinical Judgment Measurement Model (Recognize Cues, Analyze Cues, Prioritize Hypotheses, Generate Solutions, Take Action, Evaluate Outcomes). NCLEX-PN aligns with Practical/Vocational Nurse scope of practice, focused data collection, safe medication administration, and the 4-step Procedural Care framework.",
  },
  {
    q: "What are CAT, RAT, and StandAlone assessments?",
    a: "CAT (Computer Adaptive Testing) delivers a forward-only, difficulty-stepping simulation designed to mirror adaptive pacing. RAT (Readiness Assessment Test) is a timed Assessment Mode diagnostic that classifies readiness across four tiers: Very High (>=75%), High (65-74%), Borderline (55-64%), and Low (<55%). StandAlone assessments let you create custom practice sets by Subject or Client Need in either Tutor Mode or Assessment Mode.",
  },
  {
    q: "What is the difference between Tutor Mode and Assessment Mode?",
    a: "Tutor Mode lets you check each question and view detailed clinical rationales and key takeaways as you study. Assessment Mode hides correctness and rationales throughout the exam and evaluates all responses only after you submit and enter the review screen.",
  },
  {
    q: "How are Select-All-That-Apply (SATA) questions validated?",
    a: "When a SATA item specifies a required selection count, the exam runner enforces that exact selection count before allowing you to check or advance, ensuring disciplined clinical prioritization.",
  },
  {
    q: "What study tools are included in each pathway workspace?",
    a: "Each pathway includes a structured Study Library organized by Course, Subject, and Topic, SM-2 spaced-repetition Flashcards, personal Study Notes, Bookmarks, Video Lectures, Client Needs mastery breakdowns, and Performance Analytics with side-by-side attempt comparisons.",
  },
  {
    q: "Is PrepFord NCLEX affiliated with NCSBN?",
    a: "No. PrepFord NCLEX is an independent preparation platform. NCLEX-RN and NCLEX-PN are registered trademarks of the National Council of State Boards of Nursing, Inc. (NCSBN), which is not affiliated with and does not endorse PrepFord NCLEX.",
  },
];

export default function FaqsPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "FAQs", item: `${SITE_URL}/pages/faqs` },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="bg-gradient-to-br from-[#0F233F] via-[#142B4A] to-[#0D5C56] py-16 sm:py-20 px-4 sm:px-6 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-teal-100">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{BRAND.fullName} Help Center</span>
          </div>
          <h1 className="mt-4 text-3xl sm:text-5xl font-serif font-bold tracking-tight">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Direct answers about NCLEX-RN and NCLEX-PN preparation, CAT, RAT, and StandAlone assessments on {BRAND.fullName}.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {FAQS.map((item, idx) => (
            <details key={item.q} open={idx === 0} className="group p-5 sm:p-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-bold text-slate-900 dark:text-white">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-teal-700 dark:text-teal-400 text-lg font-bold transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {item.a}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/nclex-rn"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-teal-500 transition dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3">
              <GraduationCap className="h-6 w-6 text-[#0F766E]" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Explore NCLEX-RN</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">RN clinical judgment &amp; CAT prep</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-teal-600" />
          </Link>
          <Link
            href="/nclex-pn"
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-teal-500 transition dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3">
              <Stethoscope className="h-6 w-6 text-[#142B4A] dark:text-sky-400" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Explore NCLEX-PN</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">LPN/LVN safety &amp; care prep</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-teal-600" />
          </Link>
        </div>
      </section>
    </div>
  );
}
