"use client";

import React from "react";
import Link from "next/link";
import { HelpCircle, ArrowRight } from "lucide-react";
import { serializeJsonLd } from "@/lib/seo/structuredData";

interface FaqItem {
  question: string;
  answer: string;
}

const HOME_AEO_FAQS: FaqItem[] = [
  {
    question: "What is PrepFord NCLEX?",
    answer:
      "PrepFord NCLEX is an independent nursing examination preparation platform built exclusively for NCLEX-RN and NCLEX-PN licensure candidates. Each pathway provides dedicated practice exams, clinical judgment rationales, Client Needs analytics, study guides, flashcards, and personal study notes.",
  },
  {
    question: "How are the NCLEX-RN and NCLEX-PN pathways separated?",
    answer:
      "NCLEX-RN and NCLEX-PN operate as two completely independent learner pathways. NCLEX-RN is aligned with the Registered Nurse scope of practice and the 6-step NCSBN Clinical Judgment Measurement Model, while NCLEX-PN is aligned with the LPN/LVN scope of practice, focused data collection, and the 4-step Procedural Care framework. Subjects, question pools, Client Needs domains, study resources, and attempt analytics are never mixed across pathways.",
  },
  {
    question: "What is the difference between CAT, RAT, and StandAlone assessments on PrepFord NCLEX?",
    answer:
      "CAT (Computer Adaptive Testing) provides a forward-only, difficulty-stepping simulation designed to mirror adaptive pacing. RAT (Readiness Assessment Test) is a timed, assessment-mode diagnostic that classifies your readiness across four tiers (Very High, High, Borderline, and Low). StandAlone assessments let you build focused practice sets filtered by Subject or Client Need in either Tutor Mode (immediate clinical rationales) or Assessment Mode (answers evaluated only after submission).",
  },
  {
    question: "How do Tutor Mode and Assessment Mode work?",
    answer:
      "In Tutor Mode, you can reveal step-by-step clinical rationales and key takeaways while working through questions. In Assessment Mode, answer correctness and rationales remain hidden throughout the exam and are unlocked only after you submit your session and enter the review screen.",
  },
  {
    question: "Is PrepFord NCLEX affiliated with NCSBN?",
    answer:
      "No. PrepFord NCLEX is an independent educational and test preparation platform. NCLEX-RN and NCLEX-PN are registered trademarks of the National Council of State Boards of Nursing, Inc. (NCSBN), which does not sponsor or endorse PrepFord NCLEX.",
  },
];

export function GeoAeoFaqSection() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_AEO_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <section
      id="nclex-faq"
      aria-labelledby="nclex-faq-heading"
      className="bg-white py-16 px-4 sm:px-6 lg:py-24 lg:px-8 border-t border-slate-200/80 dark:bg-slate-950 dark:border-slate-800"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:bg-teal-950/60 dark:text-teal-300">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>NCLEX Preparation Guide &amp; FAQs</span>
          </div>
          <h2
            id="nclex-faq-heading"
            className="mt-3 text-2xl sm:text-4xl font-serif font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Answers to Common PrepFord NCLEX Questions
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Clear explanations of our NCLEX-RN and NCLEX-PN pathways, assessment modes, and clinical study workflows.
          </p>
        </div>

        <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/50">
          {HOME_AEO_FAQS.map((item, idx) => (
            <details
              key={item.question}
              open={idx === 0}
              className="group p-5 sm:p-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm sm:text-base font-bold text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-lg">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-teal-700 dark:text-teal-400 text-lg font-bold transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {item.answer}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm">
          <Link
            href="/nclex-rn"
            className="inline-flex items-center gap-1.5 font-semibold text-[#142B4A] hover:text-[#0F766E] dark:text-teal-300"
          >
            Explore NCLEX-RN Pathway
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">•</span>
          <Link
            href="/nclex-pn"
            className="inline-flex items-center gap-1.5 font-semibold text-[#142B4A] hover:text-[#0F766E] dark:text-teal-300"
          >
            Explore NCLEX-PN Pathway
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">•</span>
          <Link
            href="/pages/faqs"
            className="inline-flex items-center gap-1.5 font-semibold text-[#142B4A] hover:text-[#0F766E] dark:text-teal-300"
          >
            View All FAQs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
